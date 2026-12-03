import { useEffect, useState } from 'react';
import api from '../api/axiosConfig';

const nuevaReservaInicial = {
  idCliente: '',
  idHabitacion: '',
  fechaEntrada: '',
  fechaSalida: '',
  horaLlegadaEstimada: '15:00',
  nroHuespedes: 1,
  tipoDocumento: 'DNI',
  nroDocumento: '',
  nombres: '',
  apellidos: '',
  telefono: ''
};

const fechaLocal = (diasDesdeHoy = 0) => {
  const fecha = new Date();
  fecha.setDate(fecha.getDate() + diasDesdeHoy);
  fecha.setMinutes(fecha.getMinutes() - fecha.getTimezoneOffset());
  return fecha.toISOString().slice(0, 10);
};

const contarNoches = (fechaEntrada, fechaSalida) => {
  if (!fechaEntrada || !fechaSalida) return 0;
  const [anioEntrada, mesEntrada, diaEntrada] = fechaEntrada.split('-').map(Number);
  const [anioSalida, mesSalida, diaSalida] = fechaSalida.split('-').map(Number);
  return Math.max(0, (Date.UTC(anioSalida, mesSalida - 1, diaSalida) - Date.UTC(anioEntrada, mesEntrada - 1, diaEntrada)) / 86400000);
};

export default function ReservasPage() {
  const [reservas, setReservas] = useState([]);
  const [clientes, setClientes] = useState([]);
  const [habitaciones, setHabitaciones] = useState([]);
  const [mostrarFormulario, setMostrarFormulario] = useState(false);
  const [form, setForm] = useState(nuevaReservaInicial);
  const [cargandoOpciones, setCargandoOpciones] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState('');
  const [errorFormulario, setErrorFormulario] = useState('');
  const [mensaje, setMensaje] = useState('');

  useEffect(() => {
    cargarReservas();
  }, []);

  const cargarReservas = async () => {
    try {
      const res = await api.get('/recepcion/reservas');
      setReservas(res.data.datos || []);
      setError('');
    } catch (err) {
      setError(err.response?.data?.mensaje || 'No se pudieron cargar las reservas.');
    }
  };

  const abrirFormulario = async () => {
    setError('');
    setErrorFormulario('');
    setMensaje('');
    setCargandoOpciones(true);
    try {
      const [resClientes, resHabitaciones] = await Promise.all([
        api.get('/recepcion/clientes'),
        api.get('/recepcion/habitaciones/estado/LIBRE')
      ]);
      setClientes(resClientes.data.datos || []);
      setHabitaciones((resHabitaciones.data.datos || []).filter((habitacion) => habitacion.habilitada !== false));
      setForm({
        ...nuevaReservaInicial,
        fechaEntrada: fechaLocal(),
        fechaSalida: fechaLocal(1)
      });
      setMostrarFormulario(true);
    } catch (err) {
      setError(err.response?.data?.mensaje || 'No se pudieron cargar huéspedes y habitaciones disponibles.');
    } finally {
      setCargandoOpciones(false);
    }
  };

  const guardarReserva = async (e) => {
    e.preventDefault();
    setErrorFormulario('');

    if (form.fechaSalida <= form.fechaEntrada) {
      setErrorFormulario('La fecha de salida debe ser posterior a la fecha de ingreso.');
      return;
    }

    const habitacion = habitaciones.find((item) => String(item.idHabitacion) === form.idHabitacion);
    if (!habitacion) {
      setErrorFormulario('Selecciona una habitación disponible.');
      return;
    }
    if (Number(form.nroHuespedes) > habitacion.tipoHabitacion.capacidadMax) {
      setErrorFormulario(`La habitación admite hasta ${habitacion.tipoHabitacion.capacidadMax} huéspedes.`);
      return;
    }

    setGuardando(true);
    try {
      let idCliente = Number(form.idCliente);
      if (form.idCliente === 'nuevo') {
        const resCliente = await api.post('/recepcion/clientes', {
          tipoDocumento: form.tipoDocumento,
          nroDocumento: form.nroDocumento.trim(),
          nombres: form.nombres.trim(),
          apellidos: form.apellidos.trim(),
          telefono: form.telefono.trim()
        });
        const clienteNuevo = resCliente.data.datos;
        idCliente = clienteNuevo.idCliente;
        setClientes((anteriores) => [...anteriores, clienteNuevo]);
        setForm((anterior) => ({ ...anterior, idCliente: String(idCliente) }));
      }

      await api.post('/recepcion/reservas', {
        idCliente,
        idHabitacion: Number(form.idHabitacion),
        fechaEntrada: form.fechaEntrada,
        fechaSalida: form.fechaSalida,
        horaLlegadaEstimada: form.horaLlegadaEstimada || null,
        nroHuespedes: Number(form.nroHuespedes)
      });

      setMostrarFormulario(false);
      setMensaje('Reserva creada correctamente.');
      await cargarReservas();
    } catch (err) {
      setErrorFormulario(err.response?.data?.mensaje || 'No se pudo guardar la reserva.');
    } finally {
      setGuardando(false);
    }
  };

  const cancelarReserva = async (id) => {
    setError('');
    setMensaje('');
    try {
      await api.patch(`/recepcion/reservas/${id}/cancelar`);
      setMensaje('Reserva cancelada correctamente.');
      await cargarReservas();
    } catch (err) {
      setError(err.response?.data?.mensaje || 'No se pudo cancelar la reserva.');
    }
  };

  const habitacionSeleccionada = habitaciones.find(
    (item) => String(item.idHabitacion) === form.idHabitacion
  );
  const tarifaHabitacion = Number(habitacionSeleccionada?.tipoHabitacion?.tarifaBase || 0);
  const nochesReserva = contarNoches(form.fechaEntrada, form.fechaSalida);
  const totalEstimado = tarifaHabitacion * nochesReserva;

  return (
    <div>
      {mensaje && <div className="alert alert-success py-2" role="status">{mensaje}</div>}
      {error && <div className="alert alert-danger py-2" role="alert">{error}</div>}

      <div className="d-flex flex-column flex-sm-row justify-content-between align-items-sm-center gap-3 mb-4">
        <h2 className="fw-bold mb-0">Historial de Reservas y Estadías</h2>
        <button type="button" className="btn btn-gold" onClick={abrirFormulario} disabled={cargandoOpciones}>
          <i className="bi bi-calendar-plus me-2" aria-hidden="true"></i>
          {cargandoOpciones ? 'Cargando...' : 'Nueva reserva'}
        </button>
      </div>

      <div className="card-ls p-4">
        <div className="table-responsive">
          <table className="table table-dark table-hover align-middle mb-0">
            <thead>
              <tr className="text-muted small">
                <th>ID</th>
                <th>Huésped</th>
                <th>Documento</th>
                <th>Ingreso</th>
                <th>Salida</th>
                <th>Estado</th>
                <th>Acción</th>
              </tr>
            </thead>
            <tbody>
              {reservas.length === 0 ? (
                <tr>
                  <td colSpan="7" className="text-center text-muted py-4">Todavía no hay reservas registradas.</td>
                </tr>
              ) : reservas.map((reserva) => (
                <tr key={reserva.idReserva}>
                  <td>#{reserva.idReserva}</td>
                  <td className="fw-semibold">{reserva.cliente?.nombres} {reserva.cliente?.apellidos}</td>
                  <td>{reserva.cliente?.nroDocumento}</td>
                  <td>
                    {reserva.fechaEntrada}
                    <small className="d-block text-muted">
                      Llegada aprox. {reserva.horaLlegadaEstimada ? String(reserva.horaLlegadaEstimada).slice(0, 5) : 'sin indicar'}
                    </small>
                  </td>
                  <td>{reserva.fechaSalida}</td>
                  <td><span className="badge bg-info text-dark">{reserva.estado}</span></td>
                  <td>
                    {reserva.estado === 'CONFIRMADA' && (
                      <button type="button" className="btn btn-sm btn-outline-danger" onClick={() => cancelarReserva(reserva.idReserva)}>
                        Cancelar
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {mostrarFormulario && (
        <div className="modal d-block" style={{ backgroundColor: 'rgba(0,0,0,0.8)' }} role="dialog" aria-modal="true" aria-labelledby="nueva-reserva-title">
          <div className="modal-dialog modal-lg modal-dialog-centered modal-dialog-scrollable modal-fullscreen-sm-down">
            <div className="modal-content card-ls border-warning">
              <div className="modal-header border-secondary">
                <h5 className="modal-title fw-bold text-gold" id="nueva-reserva-title">Registrar una reserva</h5>
                <button type="button" className="btn-close btn-close-white" onClick={() => setMostrarFormulario(false)} aria-label="Cerrar"></button>
              </div>
              <form onSubmit={guardarReserva}>
                <div className="modal-body">
                  {errorFormulario && <div className="alert alert-danger py-2" role="alert">{errorFormulario}</div>}

                  <div className="mb-3">
                    <label className="form-label fw-semibold">Huésped</label>
                    <select className="form-select" required value={form.idCliente}
                      onChange={(e) => setForm({ ...form, idCliente: e.target.value })}>
                      <option value="" disabled>Selecciona un huésped</option>
                      <option value="nuevo" className="fw-bold text-warning" style={{ color: '#f5c842', fontWeight: 700 }}>
                        + REGISTRAR NUEVO HUÉSPED
                      </option>
                      {clientes.map((cliente) => (
                        <option key={cliente.idCliente} value={cliente.idCliente}>
                          {cliente.nombres} {cliente.apellidos} · {cliente.nroDocumento}
                        </option>
                      ))}
                    </select>
                    <div className="form-text text-warning">
                      La primera opción permite registrar un huésped que aún no aparece en la lista.
                    </div>
                  </div>

                  {form.idCliente === 'nuevo' && (
                    <div className="card-ls border-secondary p-3 mb-3">
                      <h6 className="text-gold mb-3">Datos del nuevo huésped</h6>
                      <div className="row g-2">
                        <div className="col-md-4">
                          <label className="form-label small">Tipo de documento</label>
                          <select className="form-select form-select-sm" value={form.tipoDocumento}
                            onChange={(e) => setForm({ ...form, tipoDocumento: e.target.value })}>
                            <option value="DNI">DNI</option>
                            <option value="PASAPORTE">Pasaporte</option>
                            <option value="CE">Carnet de extranjería</option>
                          </select>
                        </div>
                        <div className="col-md-8">
                          <label className="form-label small">N° de documento</label>
                          <input className="form-control form-control-sm" required value={form.nroDocumento}
                            onChange={(e) => setForm({ ...form, nroDocumento: e.target.value })} />
                        </div>
                        <div className="col-md-6">
                          <label className="form-label small">Nombres</label>
                          <input className="form-control form-control-sm" required value={form.nombres}
                            onChange={(e) => setForm({ ...form, nombres: e.target.value })} />
                        </div>
                        <div className="col-md-6">
                          <label className="form-label small">Apellidos</label>
                          <input className="form-control form-control-sm" required value={form.apellidos}
                            onChange={(e) => setForm({ ...form, apellidos: e.target.value })} />
                        </div>
                        <div className="col-md-6">
                          <label className="form-label small">Celular (opcional)</label>
                          <input className="form-control form-control-sm" value={form.telefono}
                            onChange={(e) => setForm({ ...form, telefono: e.target.value })} />
                        </div>
                      </div>
                    </div>
                  )}

                  <div className="row g-3">
                    <div className="col-md-6">
                      <label className="form-label">Habitación disponible</label>
                      <select className="form-select" required value={form.idHabitacion}
                        onChange={(e) => setForm({ ...form, idHabitacion: e.target.value })}>
                        <option value="" disabled>Selecciona una habitación</option>
                        {habitaciones.map((habitacion) => (
                          <option key={habitacion.idHabitacion} value={habitacion.idHabitacion}>
                            Hab. {habitacion.numero} · {habitacion.tipoHabitacion?.nombre} · Máx. {habitacion.tipoHabitacion?.capacidadMax} huéspedes
                          </option>
                        ))}
                      </select>
                      {habitaciones.length === 0 && <small className="text-warning">No hay habitaciones disponibles para reservar.</small>}
                    </div>
                    <div className="col-md-3">
                      <label className="form-label">Número de huéspedes</label>
                      <input type="number" className="form-control" min="1"
                        max={habitacionSeleccionada?.tipoHabitacion?.capacidadMax || 6}
                        required value={form.nroHuespedes}
                        onChange={(e) => setForm({ ...form, nroHuespedes: e.target.value })} />
                    </div>
                    <div className="col-md-3">
                      <label className="form-label">Precio por noche</label>
                      <input
                        type="text"
                        className="form-control fw-semibold text-gold"
                        value={habitacionSeleccionada ? `S/ ${tarifaHabitacion.toFixed(2)}` : ''}
                        placeholder="Elige una habitación"
                        readOnly
                        aria-live="polite"
                      />
                    </div>
                    <div className="col-md-6">
                      <label className="form-label">Fecha de ingreso</label>
                      <input type="date" className="form-control" min={fechaLocal()} required value={form.fechaEntrada}
                        onChange={(e) => setForm({ ...form, fechaEntrada: e.target.value })} />
                    </div>
                    <div className="col-md-6">
                      <label className="form-label">Fecha de salida</label>
                      <input type="date" className="form-control" min={form.fechaEntrada || fechaLocal()} required value={form.fechaSalida}
                        onChange={(e) => setForm({ ...form, fechaSalida: e.target.value })} />
                    </div>
                    <div className="col-md-6">
                      <label className="form-label">Hora estimada de llegada <span className="text-muted">(opcional)</span></label>
                      <input type="time" className="form-control" step="900" value={form.horaLlegadaEstimada}
                        onChange={(e) => setForm({ ...form, horaLlegadaEstimada: e.target.value })} />
                    </div>
                    <div className="col-md-6 d-flex align-items-end">
                      <div className="alert alert-info py-2 px-3 mb-0 w-100 small" role="note">
                        Horario estándar: check-in desde las 15:00 y check-out hasta las 12:00. La llegada indicada es aproximada.
                      </div>
                    </div>
                    <div className="col-12">
                      <div className="card-ls border-secondary p-3 d-flex flex-column flex-sm-row justify-content-between align-items-sm-center gap-2">
                        <div>
                          <div className="small text-muted">Total estimado</div>
                          <strong className="fs-5 text-gold">
                            {habitacionSeleccionada && nochesReserva > 0 ? `S/ ${totalEstimado.toFixed(2)}` : 'Selecciona habitación y fechas'}
                          </strong>
                        </div>
                        {habitacionSeleccionada && nochesReserva > 0 && (
                          <span className="small text-muted">
                            {nochesReserva} {nochesReserva === 1 ? 'noche' : 'noches'} × S/ {tarifaHabitacion.toFixed(2)} por noche
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
                <div className="modal-footer border-secondary">
                  <button type="button" className="btn btn-secondary" onClick={() => setMostrarFormulario(false)} disabled={guardando}>
                    Cancelar
                  </button>
                  <button type="submit" className="btn btn-gold px-4" disabled={guardando || habitaciones.length === 0}>
                    {guardando ? 'Registrando...' : 'Guardar reserva'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
