import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';
import App from './App';
import { CLAVE_STORAGE_PEDIDOS } from './data/repositorioLocal';
import { obtenerAyerLocalISO } from './domain/pedidos';

function valorContador(etiqueta: string): string {
  // La etiqueta también aparece como chip de estado en las tarjetas; la del
  // contador es la que vive junto a un número en su misma tarjeta.
  const tarjeta = screen
    .getAllByText(etiqueta)
    .map((nodo) => nodo.parentElement)
    .find((padre) => /\d/.test(padre?.textContent?.replace(etiqueta, '') ?? ''));
  return tarjeta?.textContent ?? '';
}

async function irAEntregas(user: ReturnType<typeof userEvent.setup>) {
  await user.click(screen.getByRole('button', { name: 'Entregas' }));
  expect(
    screen.getByRole('heading', { name: 'Entregas de hoy' })
  ).toBeInTheDocument();
}

async function abrirDetalle(
  user: ReturnType<typeof userEvent.setup>,
  numero: string,
  cliente: string
) {
  await user.click(
    screen.getByRole('button', { name: `Ver pedido ${numero} de ${cliente}` })
  );
  expect(screen.getByRole('heading', { name: cliente })).toBeInTheDocument();
}

async function renderApp() {
  const resultado = render(<App />);
  // La lista llega del repositorio asíncrono (local o Firestore).
  await screen.findByRole('heading', { name: 'Pedidos' });
  return resultado;
}

describe('App 2 — Pedidos y Entregas', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('al abrir por primera vez muestra la semilla: 4 pedidos con totales y estados exactos', async () => {
    await renderApp();

    expect(screen.getByRole('heading', { name: 'Pedidos' })).toBeInTheDocument();
    expect(screen.getByText('1 pendiente')).toBeInTheDocument();

    const tarjetas = screen.getAllByRole('listitem');
    expect(tarjetas).toHaveLength(4);
    expect(tarjetas[0]).toHaveTextContent('#001');
    expect(tarjetas[0]).toHaveTextContent('María López');
    expect(tarjetas[0]).toHaveTextContent('$230.00');
    expect(tarjetas[0]).toHaveTextContent('Preparando');
    expect(tarjetas[1]).toHaveTextContent('#002');
    expect(tarjetas[1]).toHaveTextContent('Carlos Ruiz');
    expect(tarjetas[1]).toHaveTextContent('$195.00');
    expect(tarjetas[1]).toHaveTextContent('Pendiente');
    expect(tarjetas[2]).toHaveTextContent('#003');
    expect(tarjetas[2]).toHaveTextContent('Ana Torres');
    expect(tarjetas[2]).toHaveTextContent('$330.00');
    expect(tarjetas[2]).toHaveTextContent('En camino');
    expect(tarjetas[3]).toHaveTextContent('#004');
    expect(tarjetas[3]).toHaveTextContent('Pedro Sánchez');
    expect(tarjetas[3]).toHaveTextContent('$60.00');
    expect(tarjetas[3]).toHaveTextContent('Entregado');
    expect(tarjetas[3]).toHaveTextContent('Ayer');
  });

  it('sin Firebase configurado funciona en modo local con aviso ámbar, sin login', async () => {
    await renderApp();
    expect(screen.getByText(/Modo local/)).toBeInTheDocument();
    expect(screen.queryByTestId('inicio-sesion')).not.toBeInTheDocument();
    expect(screen.getByText('María López')).toBeInTheDocument();
  });

  it('filtra por estado con las píldoras', async () => {
    const user = userEvent.setup();
    await renderApp();

    await user.click(screen.getByRole('button', { name: 'Entregado' }));
    let tarjetas = screen.getAllByRole('listitem');
    expect(tarjetas).toHaveLength(1);
    expect(tarjetas[0]).toHaveTextContent('Pedro Sánchez');

    await user.click(screen.getByRole('button', { name: 'Cancelado' }));
    expect(
      screen.getByText('No hay pedidos con estado Cancelado.')
    ).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Todos' }));
    tarjetas = screen.getAllByRole('listitem');
    expect(tarjetas).toHaveLength(4);
  });

  it('Entregas de hoy: contadores 2/1/0, cobrado $0 y sin el pedido de ayer', async () => {
    const user = userEvent.setup();
    await renderApp();
    await irAEntregas(user);

    expect(valorContador('Pendientes de entregar')).toContain('2');
    expect(valorContador('En camino')).toContain('1');
    expect(valorContador('Entregadas')).toContain('0');
    expect(screen.getByTestId('total-cobrado-hoy')).toHaveTextContent('$0.00');

    const entregas = screen.getAllByRole('listitem');
    expect(entregas).toHaveLength(3);
    expect(entregas[0]).toHaveTextContent('María López');
    expect(entregas[1]).toHaveTextContent('Carlos Ruiz');
    expect(entregas[2]).toHaveTextContent('Ana Torres');
    expect(screen.queryByText('Pedro Sánchez')).not.toBeInTheDocument();
    // Solo el pedido En camino ofrece marcar entregado.
    expect(
      screen.getAllByRole('button', { name: /Marcar entregado/ })
    ).toHaveLength(1);
  });

  it('cobro en Entregas: entregar #003 en Efectivo lo deja pagado y cobrado hoy pasa a $330', async () => {
    const user = userEvent.setup();
    await renderApp();
    await irAEntregas(user);

    await user.click(
      screen.getByRole('button', {
        name: 'Marcar entregado pedido de Ana Torres',
      })
    );
    const dialogo = screen.getByRole('dialog');
    expect(within(dialogo).getByText('$330.00')).toBeInTheDocument();
    expect(
      within(dialogo).getByRole('radio', { name: 'Efectivo' })
    ).toBeChecked();

    await user.click(
      within(dialogo).getByRole('button', { name: 'Confirmar entrega' })
    );

    await waitFor(() =>
      expect(screen.getByTestId('total-cobrado-hoy')).toHaveTextContent('$330.00')
    );
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(valorContador('En camino')).toContain('0');
    expect(valorContador('Entregadas')).toContain('1');
    const tarjetaAna = screen
      .getAllByRole('listitem')
      .find((li) => li.textContent?.includes('Ana Torres'));
    expect(tarjetaAna).toHaveTextContent('Entregado');
    expect(tarjetaAna).toHaveTextContent('Pagado · Efectivo');
  });

  it('un pedido ya pagado se marca entregado directo, sin preguntar método', async () => {
    const user = userEvent.setup();
    await renderApp();

    await abrirDetalle(user, '#002', 'Carlos Ruiz');
    await user.click(screen.getByRole('button', { name: 'Pasar a Preparando' }));
    await user.click(
      await screen.findByRole('button', { name: 'Pasar a En camino' })
    );

    await irAEntregas(user);
    await user.click(
      screen.getByRole('button', {
        name: 'Marcar entregado pedido de Carlos Ruiz',
      })
    );

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    await waitFor(() =>
      expect(screen.getByTestId('total-cobrado-hoy')).toHaveTextContent('$195.00')
    );
    expect(valorContador('Entregadas')).toContain('1');
  });

  it('detalle muestra datos, líneas, total e historial; el cobro puede cambiar el método a Tarjeta', async () => {
    const user = userEvent.setup();
    await renderApp();

    await abrirDetalle(user, '#003', 'Ana Torres');
    expect(screen.getByText('Calle Olivos 8')).toBeInTheDocument();
    expect(screen.getByText('1 × Charola de tacos')).toBeInTheDocument();
    expect(screen.getByText('2 × Refresco 2 L')).toBeInTheDocument();
    expect(screen.getByText('Efectivo · Pendiente de pago')).toBeInTheDocument();
    expect(screen.getByText('Historial de cambios')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Marcar entregado' }));
    const dialogo = screen.getByRole('dialog');
    await user.click(within(dialogo).getByRole('radio', { name: 'Tarjeta' }));
    await user.click(
      within(dialogo).getByRole('button', { name: 'Confirmar entrega' })
    );

    expect(await screen.findByText('Tarjeta · Pagado')).toBeInTheDocument();
    // Entregado ya no ofrece cambiar de estado ni cancelar.
    expect(
      screen.queryByRole('button', { name: 'Cancelar pedido' })
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Marcar entregado' })
    ).not.toBeInTheDocument();
  });

  it('cancelar pide confirmación con el texto exacto y el cancelado sale de Entregas', async () => {
    const user = userEvent.setup();
    await renderApp();

    await abrirDetalle(user, '#002', 'Carlos Ruiz');
    await user.click(screen.getByRole('button', { name: 'Cancelar pedido' }));
    expect(
      screen.getByRole('heading', {
        name: '¿Seguro que quieres cancelar este pedido?',
      })
    ).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Volver' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Cancelar pedido' }));
    await user.click(
      screen.getByRole('button', { name: 'Confirmar cancelación' })
    );
    // Chip de estado + registro en el historial.
    expect((await screen.findAllByText('Cancelado')).length).toBeGreaterThanOrEqual(2);
    expect(
      screen.queryByRole('button', { name: 'Pasar a Preparando' })
    ).not.toBeInTheDocument();

    await irAEntregas(user);
    expect(valorContador('Pendientes de entregar')).toContain('1');
    expect(screen.queryByText('Carlos Ruiz')).not.toBeInTheDocument();
  });

  it('nuevo pedido válido se guarda como #005 con su total calculado y persiste al reabrir', async () => {
    const user = userEvent.setup();
    const { unmount } = await renderApp();

    await user.click(screen.getByRole('button', { name: 'Nuevo pedido' }));
    await user.type(screen.getByLabelText(/Cliente/), 'Elena Gómez');
    await user.type(screen.getByLabelText(/Dirección de entrega/), 'Calle Pino 14');
    await user.type(screen.getByLabelText(/Descripción/), 'Conchas');
    const cantidad = screen.getByLabelText(/Cantidad/);
    await user.clear(cantidad);
    await user.type(cantidad, '2');
    await user.type(screen.getByLabelText(/Precio unitario/), '50');

    await user.click(screen.getByRole('button', { name: 'Agregar línea' }));
    const descripciones = screen.getAllByLabelText(/Descripción/);
    const precios = screen.getAllByLabelText(/Precio unitario/);
    await user.type(descripciones[1], 'Café de olla');
    await user.type(precios[1], '35');
    expect(screen.getByTestId('total-nuevo-pedido')).toHaveTextContent('$135.00');

    await user.click(screen.getByRole('button', { name: 'Guardar pedido' }));

    expect(
      await screen.findByRole('heading', { name: 'Pedidos' })
    ).toBeInTheDocument();
    const tarjeta = screen
      .getAllByRole('listitem')
      .find((li) => li.textContent?.includes('Elena Gómez'));
    expect(tarjeta).toHaveTextContent('#005');
    expect(tarjeta).toHaveTextContent('$135.00');
    expect(tarjeta).toHaveTextContent('Pendiente');

    unmount();
    await renderApp();
    expect(await screen.findByText('Elena Gómez')).toBeInTheDocument();
    expect(screen.getByText('#005')).toBeInTheDocument();
  });

  it('cantidad 1.5 muestra el mensaje exacto y no guarda', async () => {
    const user = userEvent.setup();
    await renderApp();

    await user.click(screen.getByRole('button', { name: 'Nuevo pedido' }));
    await user.type(screen.getByLabelText(/Cliente/), 'Elena Gómez');
    await user.type(screen.getByLabelText(/Dirección de entrega/), 'Calle Pino 14');
    await user.type(screen.getByLabelText(/Descripción/), 'Pan');
    const cantidad = screen.getByLabelText(/Cantidad/);
    await user.clear(cantidad);
    await user.type(cantidad, '1.5');
    await user.type(screen.getByLabelText(/Precio unitario/), '20');

    await user.click(screen.getByRole('button', { name: 'Guardar pedido' }));

    expect(
      screen.getByText('La cantidad debe ser un número entero.')
    ).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: 'Nuevo pedido' })
    ).toBeInTheDocument();
  });

  it('fecha anterior a hoy muestra el mensaje exacto y no guarda', async () => {
    const user = userEvent.setup();
    await renderApp();

    await user.click(screen.getByRole('button', { name: 'Nuevo pedido' }));
    await user.type(screen.getByLabelText(/Cliente/), 'Elena Gómez');
    await user.type(screen.getByLabelText(/Dirección de entrega/), 'Calle Pino 14');
    fireEvent.change(screen.getByLabelText(/Fecha de entrega/), {
      target: { value: obtenerAyerLocalISO() },
    });
    await user.type(screen.getByLabelText(/Descripción/), 'Pan');
    await user.type(screen.getByLabelText(/Precio unitario/), '20');

    await user.click(screen.getByRole('button', { name: 'Guardar pedido' }));

    expect(
      screen.getByText('La fecha de entrega no puede ser anterior a hoy.')
    ).toBeInTheDocument();
  });

  it('un pedido de hoy sin hora va al final de Entregas como "Sin hora"', async () => {
    const user = userEvent.setup();
    await renderApp();

    await user.click(screen.getByRole('button', { name: 'Nuevo pedido' }));
    await user.type(screen.getByLabelText(/Cliente/), 'Zoe Sin Hora');
    await user.type(screen.getByLabelText(/Dirección de entrega/), 'Calle Luna 1');
    await user.type(screen.getByLabelText(/Descripción/), 'Pan');
    await user.type(screen.getByLabelText(/Precio unitario/), '20');
    await user.click(screen.getByRole('button', { name: 'Guardar pedido' }));
    expect(await screen.findByText('Zoe Sin Hora')).toBeInTheDocument();

    await irAEntregas(user);
    const entregas = screen.getAllByRole('listitem');
    expect(entregas).toHaveLength(4);
    expect(entregas[3]).toHaveTextContent('Zoe Sin Hora');
    expect(entregas[3]).toHaveTextContent('Sin hora');
    expect(valorContador('Pendientes de entregar')).toContain('3');
  });

  it('sin pedidos guardados, Entregas muestra el mensaje de vacío', async () => {
    window.localStorage.setItem(CLAVE_STORAGE_PEDIDOS, '[]');
    const user = userEvent.setup();
    await renderApp();

    expect(screen.getByText('0 pendientes')).toBeInTheDocument();
    await irAEntregas(user);
    expect(screen.getByText('No hay entregas para hoy.')).toBeInTheDocument();
    expect(screen.getByTestId('total-cobrado-hoy')).toHaveTextContent('$0.00');
  });

  it('el formulario permite quitar líneas agregadas y cancelar vuelve a la lista', async () => {
    const user = userEvent.setup();
    await renderApp();

    await user.click(screen.getByRole('button', { name: 'Nuevo pedido' }));
    expect(screen.getByRole('button', { name: 'Quitar línea 1' })).toBeDisabled();

    await user.click(screen.getByRole('button', { name: 'Agregar línea' }));
    expect(screen.getAllByLabelText(/Descripción/)).toHaveLength(2);
    await user.click(screen.getByRole('button', { name: 'Quitar línea 2' }));
    expect(screen.getAllByLabelText(/Descripción/)).toHaveLength(1);

    await user.click(screen.getByRole('button', { name: 'Cancelar' }));
    expect(screen.getByRole('heading', { name: 'Pedidos' })).toBeInTheDocument();
  });
});
