import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import api from '../api/axiosConfig';

export default function RecepcionPage() {
  const [habitaciones, setHabitaciones] = useState([]);
  const [filtro, setFiltro] = useState('TODAS');
  const [mensaje, setMensaje] = useState('');
  const [error, setError] = useState('');

  // Modal Check-In
  const [habCheckIn, setHabCheckIn] = useState(null);
  const [formCheckIn, setFormCheckIn] = useState({
    tipoDocumento: 'DNI',
    nroDocumento: '',
    idReserva: null,
    nombres: '',
    apellidos: '',
    razonSocial: '',
    direccion: '',
    telefono: '',
    email: '',
    nroHuespedes: 2,
    cantidadTurnos: 1,
    descuento: 0,
    metodoPago: 'EFECTIVO',
    pagadoAlIngresar: true,
    nroTransaccion: '',
    tipoComprobante: 'BOLETA'
  });

  // Modal Check-Out
  const [habCheckOut, setHabCheckOut] = useState(null);
  const [formCheckOut, setFormCheckOut] = useState({
    moraAdicional: 0,
    descuentoAdicional: 0,
    metodoPago: 'EFECTIVO',
    nroTransaccion: '',
    tipoComprobante: 'BOLETA'
  });

  // Modal Comprobante generado
  const [comprobanteEmitido, setComprobanteEmitido] = useState(null);
  const [checkInSuccess, setCheckInSuccess] = useState(null);
  const [checkOutSuccess, setCheckOutSuccess] = useState(null);
  const [reservaCheckIn, setReservaCheckIn] = useState(null);
  const [reservaFuturaCheckIn, setReservaFuturaCheckIn] = useState(null);

  useEffect(() => {
    cargarHabitaciones();
  }, []);

  const cargarHabitaciones = async () => {
    try {
      const res = await api.get('/recepcion/habitaciones');
      setHabitaciones(res.data.datos);
    } catch (err) {
      setError('No se pudieron cargar las habitaciones.');
    }
  };

  const buscarClientePorDni = async () => {
    if (!formCheckIn.nroDocumento || formCheckIn.idReserva) return;
    try {
      const res = await api.get(`/recepcion/clientes/documento/${formCheckIn.nroDocumento}`);
      const c = res.data.datos;
      setFormCheckIn((prev) => ({
        ...prev,
        nombres: c.nombres || '',
        apellidos: c.apellidos || '',
        razonSocial: c.razonSocial || '',
        direccion: c.direccion || '',
        telefono: c.telefono || '',
        email: c.email || ''
      }));
      setMensaje('Cliente frecuente encontrado y datos completados.');
    } catch {
      // Si no existe, se registrará al confirmar el check-in
    }
  };

  const abrirModalCheckIn = (hab) => {
    setError('');
    setMensaje('');
    setReservaCheckIn(null);
    setReservaFuturaCheckIn(null);
    setHabCheckIn(hab);
    setFormCheckIn({
      tipoDocumento: 'DNI',
      nroDocumento: '',
      idReserva: null,
      nombres: '',
      apellidos: '',
      razonSocial: '',
      direccion: '',
      telefono: '',
      email: '',
      nroHuespedes: 2,
      cantidadTurnos: 1,
      descuento: 0,
      metodoPago: 'EFECTIVO',
      pagadoAlIngresar: true,
      nroTransaccion: '',
      tipoComprobante: 'BOLETA'
    });
  };

  const abrirCheckInReserva = async (hab) => {
    setError('');
    setMensaje('');
    try {
      const res = await api.get(`/recepcion/habitaciones/${hab.idHabitacion}/reserva-activa`);
      const reserva = res.data.datos;
      const hoy = new Date();
      hoy.setHours(0, 0, 0, 0);
      const fechaEntrada = new Date(`${reserva.fechaEntrada}T00:00:00`);
      const fechaSalida = new Date(`${reserva.fechaSalida}T00:00:00`);

      if (hoy < fechaEntrada) {
        const maxTurnos = Math.min(10, Math.floor((fechaEntrada.getTime() - Date.now()) / (8 * 60 * 60 * 1000)));
        if (maxTurnos < 1) {
          setError(`La habitación está reservada desde el ${fechaEntrada.toLocaleDateString('es-PE')} y ya no queda tiempo para un turno de 8 horas.`);
          return;
        }
        setReservaCheckIn(null);
        setReservaFuturaCheckIn({ ...reserva, maxTurnos });
        setHabCheckIn(hab);
        setFormCheckIn({
          tipoDocumento: 'DNI',
          nroDocumento: '',
          idReserva: null,
          nombres: '',
          apellidos: '',
          razonSocial: '',
          direccion: '',
          telefono: '',
          email: '',
          nroHuespedes: 1,
          cantidadTurnos: 1,
          descuento: 0,
          metodoPago: 'EFECTIVO',
          pagadoAlIngresar: true,
          nroTransaccion: '',
          tipoComprobante: 'BOLETA'
        });
        return;
      }
      if (hoy >= fechaSalida) {
        setError('El periodo de esta reserva ya finalizó.');
        return;
      }

      const noches = Math.max(1, Math.round((fechaSalida - fechaEntrada) / 86400000));
      setReservaCheckIn(reserva);
      setHabCheckIn(hab);
      setFormCheckIn({
        tipoDocumento: reserva.cliente.tipoDocumento,
        nroDocumento: reserva.cliente.nroDocumento,
        idReserva: reserva.idReserva,
        nombres: reserva.cliente.nombres,
        apellidos: reserva.cliente.apellidos,
        razonSocial: reserva.cliente.razonSocial || '',
        direccion: reserva.cliente.direccion || '',
        telefono: reserva.cliente.telefono || '',
        email: reserva.cliente.email || '',
        nroHuespedes: reserva.nroHuespedes,
        cantidadTurnos: noches,
        descuento: 0,
        metodoPago: 'EFECTIVO',
        pagadoAlIngresar: true,
        nroTransaccion: '',
        tipoComprobante: 'BOLETA'
      });
    } catch (err) {
      setError(err.response?.data?.mensaje || 'No se pudo cargar la reserva de esta habitación.');
    }
  };

  const confirmarCheckIn = async (e) => {
    e.preventDefault();
    setError('');
    try {
      const payload = {
        ...formCheckIn,
        idHabitacion: habCheckIn.idHabitacion,
        nroHuespedes: Number(formCheckIn.nroHuespedes),
        cantidadTurnos: Number(formCheckIn.cantidadTurnos),
        descuento: Number(formCheckIn.descuento)
      };
      const res = await api.post('/recepcion/checkin', payload);
      setMensaje(`Check-in registrado: Habitación ${habCheckIn.numero} - ${formCheckIn.nombres} ${formCheckIn.apellidos}`);
      setHabCheckIn(null);
      setReservaCheckIn(null);
      setReservaFuturaCheckIn(null);
      await new Promise((resolve) => window.setTimeout(resolve, 250));
      setCheckInSuccess({ comprobante: res.data.datos?.comprobante || null });
      cargarHabitaciones();
    } catch (err) {
      setError(err.response?.data?.mensaje || 'Error al registrar check-in. Verifica que la caja esté abierta.');
    }
  };

  const responderCheckInSuccess = (aceptar) => {
    if (aceptar && checkInSuccess?.comprobante) {
      setComprobanteEmitido(checkInSuccess.comprobante);
    }
    setCheckInSuccess(null);
  };

  const confirmarCheckOut = async (e) => {
    e.preventDefault();
    setError('');
    try {
      const payload = {
        ...formCheckOut,
        idHabitacion: habCheckOut.idHabitacion,
        moraAdicional: Number(formCheckOut.moraAdicional),
        descuentoAdicional: Number(formCheckOut.descuentoAdicional)
      };
      const res = await api.post('/recepcion/checkout', payload);
      setHabCheckOut(null);
      await new Promise((resolve) => window.setTimeout(resolve, 250));
      setCheckOutSuccess({ comprobante: res.data.datos?.comprobante || null });
      cargarHabitaciones();
    } catch (err) {
      setError(err.response?.data?.mensaje || 'Error al procesar check-out.');
    }
  };

  const responderCheckOutSuccess = (aceptar) => {
    if (aceptar && checkOutSuccess?.comprobante) {
      setComprobanteEmitido(checkOutSuccess.comprobante);
    }
    setCheckOutSuccess(null);
  };

  const marcarComoLimpia = async (hab) => {
    try {
      await api.post('/limpieza/registrar', {
        idHabitacion: hab.idHabitacion,
        estadoResultante: 'LIMPIA',
        observacion: 'Limpieza conformada desde recepción'
      });
      setMensaje(`Habitación ${hab.numero} marcada como LIBRE.`);
      cargarHabitaciones();
    } catch (err) {
      setError(err.response?.data?.mensaje || 'No se pudo actualizar el estado.');
    }
  };

  const desbloquearHabitacion = async (hab) => {
    try {
      await api.patch(`/recepcion/habitaciones/${hab.idHabitacion}/desbloquear`);
      setMensaje(`Habitación ${hab.numero} desbloqueada y disponible.`);
      cargarHabitaciones();
    } catch (err) {
      setError(err.response?.data?.mensaje || 'Error al desbloquear.');
    }
  };

  const filtradas = habitaciones.filter((h) => (filtro === 'TODAS' ? true : h.estado === filtro));
  const contar = (est) => habitaciones.filter((h) => h.estado === est).length;

  const totalCalculado = habCheckIn
    ? Math.max(0, Number(reservaCheckIn?.tarifaNoche || habCheckIn.tipoHabitacion?.tarifaBase || 0) * Number(formCheckIn.cantidadTurnos || 1) - Number(formCheckIn.descuento || 0))
    : 0;

  return (
    <div>
      {mensaje && (
        <div className="alert alert-success alert-dismissible fade show py-2" role="alert">
          <i className="bi bi-check-circle-fill me-2"></i>{mensaje}
          <button type="button" className="btn-close" onClick={() => setMensaje('')}></button>
        </div>
      )}
      {error && (
        <div className="alert alert-danger alert-dismissible fade show py-2" role="alert">
          <i className="bi bi-exclamation-octagon-fill me-2"></i>{error}
          <button type="button" className="btn-close" onClick={() => setError('')}></button>
        </div>
      )}

      <div className="d-flex justify-content-between align-items-center mb-3">
        <div>
          <h2 className="fw-bold mb-0">Recepción general</h2>
          <p className="text-muted mb-0">Estado de las habitaciones en tiempo real</p>
        </div>
        <button className="btn btn-sm btn-outline-gold" onClick={cargarHabitaciones}>
          <i className="bi bi-arrow-clockwise me-1"></i> Actualizar
        </button>
      </div>

      {/* Filtros por estado (como en tus prototipos) */}
      <div className="d-flex flex-wrap gap-2 mb-4">
        <button className={`btn btn-sm rounded-pill px-3 ${filtro === 'TODAS' ? 'btn-gold' : 'btn-outline-gold'}`} onClick={() => setFiltro('TODAS')}>
          Todas ({habitaciones.length})
        </button>
        <button className={`btn btn-sm rounded-pill px-3 ${filtro === 'LIBRE' ? 'btn-success' : 'btn-outline-success'}`} onClick={() => setFiltro('LIBRE')}>
          Libres ({contar('LIBRE')})
        </button>
        <button className={`btn btn-sm rounded-pill px-3 ${filtro === 'OCUPADA' ? 'btn-danger' : 'btn-outline-danger'}`} onClick={() => setFiltro('OCUPADA')}>
          Ocupadas ({contar('OCUPADA')})
        </button>
        <button className={`btn btn-sm rounded-pill px-3 ${filtro === 'EN_LIMPIEZA' ? 'btn-primary' : 'btn-outline-primary'}`} onClick={() => setFiltro('EN_LIMPIEZA')}>
          Limpieza ({contar('EN_LIMPIEZA')})
        </button>
        <button className={`btn btn-sm rounded-pill px-3 ${filtro === 'BLOQUEADA' ? 'btn-warning' : 'btn-outline-warning'}`} onClick={() => setFiltro('BLOQUEADA')}>
          Bloqueadas ({contar('BLOQUEADA')})
        </button>
      </div>

      {/* Grilla de habitaciones */}
      <div className="row g-3">
        {filtradas.map((hab) => (
          <div key={hab.idHabitacion} className="col-sm-6 col-md-4 col-lg-3">
            <div className={`room-card room-${hab.estado} h-100`}>
              <div className="room-header">{hab.estado.replace('_', ' ')}</div>
              <div className="p-3 text-center">
                <h2 className="fw-bold mb-0">{hab.numero}</h2>
                <div className="text-muted small">{hab.tipoHabitacion?.nombre}</div>
                <div className="fw-bold text-gold my-2">
                  S/ {Number(hab.tipoHabitacion?.tarifaBase || 0).toFixed(0)} / turno
                </div>
                {hab.motivoBloqueo && (
                  <div className="small text-warning mb-2">{hab.motivoBloqueo}</div>
                )}

                <div className="mt-3">
                  {hab.estado === 'LIBRE' && (
                    <button className="btn btn-success btn-sm w-100 fw-semibold" onClick={() => abrirModalCheckIn(hab)}>
                      Hacer check in
                    </button>
                  )}
                  {hab.estado === 'RESERVADA' && (
                    <button className="btn btn-warning btn-sm w-100 fw-semibold" onClick={() => abrirCheckInReserva(hab)}>
                      Check-in antes de reserva
                    </button>
                  )}
                  {hab.estado === 'OCUPADA' && (
                    <button className="btn btn-danger btn-sm w-100 fw-semibold" onClick={() => { setError(''); setMensaje(''); setHabCheckOut(hab); }}>
                      Hacer check out
                    </button>
                  )}
                  {hab.estado === 'EN_LIMPIEZA' && (
                    <button className="btn btn-primary btn-sm w-100 fw-semibold" onClick={() => marcarComoLimpia(hab)}>
                      Marcar como limpia
                    </button>
                  )}
                  {hab.estado === 'BLOQUEADA' && (
                    <button className="btn btn-warning btn-sm w-100 fw-semibold text-dark" onClick={() => desbloquearHabitacion(hab)}>
                      Desbloquear
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* MODAL CHECK-IN (Registro de nuevo alojamiento) */}
      {habCheckIn && (
        <div className="modal d-block" style={{ backgroundColor: 'rgba(0,0,0,0.8)' }}>
          <div className="modal-dialog modal-lg modal-dialog-centered">
            <div className="modal-content card-ls border-warning">
              <div className="modal-header border-secondary">
                <h5 className="modal-title fw-bold text-gold">
                  {reservaCheckIn ? 'Check-in de reserva' : reservaFuturaCheckIn ? 'Check-in antes de reserva' : 'Registro de nuevo alojamiento'} · Hab. {habCheckIn.numero} ({habCheckIn.tipoHabitacion?.nombre})
                </h5>
                <button type="button" className="btn-close btn-close-white" onClick={() => { setHabCheckIn(null); setReservaCheckIn(null); setReservaFuturaCheckIn(null); }}></button>
              </div>
              <form onSubmit={confirmarCheckIn}>
                <div className="modal-body">
                  {error && <div className="alert alert-danger py-2" role="alert">{error}</div>}
                  {reservaCheckIn && (
                    <div className="alert alert-info py-2">
                      Reserva confirmada del {reservaCheckIn.fechaEntrada} al {reservaCheckIn.fechaSalida}. Se cobrará según las noches reservadas.
                    </div>
                  )}
                  {reservaFuturaCheckIn && (
                    <div className="alert alert-warning py-2">
                      Esta habitación tiene una reserva futura desde el {reservaFuturaCheckIn.fechaEntrada}. Puedes registrar a otro huésped ahora, con un máximo de {reservaFuturaCheckIn.maxTurnos} turnos de 8 horas, para dejarla disponible antes de esa fecha.
                    </div>
                  )}
                  <h6 className="text-gold mb-2">1. Datos del huésped</h6>
                  <div className="row g-2 mb-3">
                    <div className="col-md-3">
                      <label className="form-label small">Tipo Doc.</label>
                      <select className="form-select form-select-sm" value={formCheckIn.tipoDocumento} disabled={Boolean(reservaCheckIn)} onChange={(e) => setFormCheckIn({ ...formCheckIn, tipoDocumento: e.target.value })}>
                        <option value="DNI">DNI</option>
                        <option value="PASAPORTE">Pasaporte</option>
                        <option value="CE">Carnet Ext.</option>
                      </select>
                    </div>
                    <div className="col-md-4">
                      <label className="form-label small">N° Documento *</label>
                      <div className="input-group input-group-sm">
                        <input type="text" className="form-control" required readOnly={Boolean(reservaCheckIn)} value={formCheckIn.nroDocumento}
                          onChange={(e) => setFormCheckIn({ ...formCheckIn, nroDocumento: e.target.value })}
                          onBlur={buscarClientePorDni} />
                        {!reservaCheckIn && (
                          <button type="button" className="btn btn-outline-gold" onClick={buscarClientePorDni} title="Buscar cliente">
                            <i className="bi bi-search"></i>
                          </button>
                        )}
                      </div>
                    </div>
                    <div className="col-md-5">
                      <label className="form-label small">Celular</label>
                      <input type="text" className="form-control form-control-sm" readOnly={Boolean(reservaCheckIn)} value={formCheckIn.telefono}
                        onChange={(e) => setFormCheckIn({ ...formCheckIn, telefono: e.target.value })} />
                    </div>
                    <div className="col-md-6">
                      <label className="form-label small">Nombres *</label>
                      <input type="text" className="form-control form-control-sm" required readOnly={Boolean(reservaCheckIn)} value={formCheckIn.nombres}
                        onChange={(e) => setFormCheckIn({ ...formCheckIn, nombres: e.target.value })} />
                    </div>
                    <div className="col-md-6">
                      <label className="form-label small">Apellidos *</label>
                      <input type="text" className="form-control form-control-sm" required readOnly={Boolean(reservaCheckIn)} value={formCheckIn.apellidos}
                        onChange={(e) => setFormCheckIn({ ...formCheckIn, apellidos: e.target.value })} />
                    </div>
                    <div className="col-md-6">
                      <label className="form-label small">Dirección</label>
                      <input type="text" className="form-control form-control-sm" readOnly={Boolean(reservaCheckIn)} value={formCheckIn.direccion}
                        onChange={(e) => setFormCheckIn({ ...formCheckIn, direccion: e.target.value })} />
                    </div>
                    <div className="col-md-6">
                      <label className="form-label small">Razón Social (Opcional)</label>
                      <input type="text" className="form-control form-control-sm" readOnly={Boolean(reservaCheckIn)} value={formCheckIn.razonSocial}
                        onChange={(e) => setFormCheckIn({ ...formCheckIn, razonSocial: e.target.value })} />
                    </div>
                  </div>

                  <h6 className="text-gold mb-2">2. Datos de alojamiento y pago</h6>
                  <div className="row g-2">
                    <div className="col-md-3">
                      <label className="form-label small">{reservaCheckIn ? 'Noches reservadas' : reservaFuturaCheckIn ? 'Turnos antes de la reserva (8h)' : 'Turnos (1 = 8h)'}</label>
                      <input type="number" min="1" max={reservaFuturaCheckIn?.maxTurnos || 10} className="form-control form-control-sm" readOnly={Boolean(reservaCheckIn)} value={formCheckIn.cantidadTurnos}
                        onChange={(e) => setFormCheckIn({ ...formCheckIn, cantidadTurnos: e.target.value })} />
                    </div>
                    <div className="col-md-3">
                      <label className="form-label small">Huéspedes</label>
                      <input type="number" min="1" max="6" className="form-control form-control-sm" readOnly={Boolean(reservaCheckIn)} value={formCheckIn.nroHuespedes}
                        onChange={(e) => setFormCheckIn({ ...formCheckIn, nroHuespedes: e.target.value })} />
                    </div>
                    <div className="col-md-3">
                      <label className="form-label small">Descuento (S/)</label>
                      <input type="number" min="0" step="0.5" className="form-control form-control-sm" value={formCheckIn.descuento}
                        onChange={(e) => setFormCheckIn({ ...formCheckIn, descuento: e.target.value })} />
                    </div>
                    <div className="col-md-3">
                      <label className="form-label small">Total a pagar</label>
                      <div className="form-control form-control-sm fw-bold text-gold">S/ {totalCalculado.toFixed(2)}</div>
                    </div>
                    <div className="col-md-4">
                      <label className="form-label small">Método de pago</label>
                      <select className="form-select form-select-sm" value={formCheckIn.metodoPago}
                        onChange={(e) => setFormCheckIn((prev) => ({
                          ...prev,
                          metodoPago: e.target.value,
                          nroTransaccion: e.target.value === 'YAPE' ? prev.nroTransaccion : ''
                        }))}>
                        <option value="EFECTIVO">Efectivo</option>
                        <option value="YAPE">Yape</option>
                      </select>
                    </div>
                    <div className="col-md-4">
                      <label className="form-label small">Comprobante</label>
                      <select className="form-select form-select-sm" value={formCheckIn.tipoComprobante}
                        onChange={(e) => setFormCheckIn({ ...formCheckIn, tipoComprobante: e.target.value })}>
                        <option value="BOLETA">Boleta Electrónica</option>
                        <option value="TICKET">Ticket</option>
                      </select>
                    </div>
                    {formCheckIn.metodoPago === 'YAPE' && (
                      <div className="col-md-4">
                        <label className="form-label small">N° Operación (Yape)</label>
                        <input type="text" className="form-control form-control-sm" placeholder="Opcional" value={formCheckIn.nroTransaccion}
                          onChange={(e) => setFormCheckIn({ ...formCheckIn, nroTransaccion: e.target.value })} />
                      </div>
                    )}
                  </div>
                </div>
                <div className="modal-footer border-secondary">
                  <button type="button" className="btn btn-secondary btn-sm" onClick={() => { setHabCheckIn(null); setReservaCheckIn(null); setReservaFuturaCheckIn(null); }}>Cancelar</button>
                  <button type="submit" className="btn btn-gold btn-sm px-4">Registrar alojamiento</button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {checkInSuccess && createPortal(
        <div
          className="position-fixed top-0 start-0 w-100 h-100 d-flex align-items-center justify-content-center p-3"
          style={{ backgroundColor: 'rgba(0,0,0,0.8)', zIndex: 2000 }}
          role="dialog"
          aria-modal="true"
          aria-labelledby="checkin-success-title"
        >
          <div className="card-ls border-success rounded-4 shadow-lg w-100" style={{ maxWidth: '440px' }}>
            <div className="p-4">
              <div className="d-flex align-items-center gap-3 mb-3">
                <i className="bi bi-check-circle-fill text-success fs-3" aria-hidden="true"></i>
                <h5 className="fw-bold text-success mb-0" id="checkin-success-title">Huésped registrado</h5>
              </div>
              <p className="mb-4">
                {checkInSuccess.comprobante
                  ? 'El check-in se registró correctamente. ¿Deseas ver el comprobante?'
                  : 'El check-in se registró correctamente.'}
              </p>
              <div className="d-flex justify-content-end gap-2">
                <button type="button" className="btn btn-secondary btn-sm" onClick={() => responderCheckInSuccess(false)}>
                  Cancelar
                </button>
                <button type="button" className="btn btn-success btn-sm" onClick={() => responderCheckInSuccess(true)}>
                  Aceptar
                </button>
              </div>
            </div>
          </div>
        </div>,
        document.body
      )}

      {checkOutSuccess && createPortal(
        <div
          className="position-fixed top-0 start-0 w-100 h-100 d-flex align-items-center justify-content-center p-3"
          style={{ backgroundColor: 'rgba(0,0,0,0.8)', zIndex: 2000 }}
          role="dialog"
          aria-modal="true"
          aria-labelledby="checkout-success-title"
        >
          <div className="card-ls border-success rounded-4 shadow-lg w-100" style={{ maxWidth: '440px' }}>
            <div className="p-4">
              <div className="d-flex align-items-center gap-3 mb-3">
                <i className="bi bi-check-circle-fill text-success fs-3" aria-hidden="true"></i>
                <h5 className="fw-bold text-success mb-0" id="checkout-success-title">Check-out realizado</h5>
              </div>
              <p className="mb-4">
                {checkOutSuccess.comprobante
                  ? 'El check-out se completó correctamente y la habitación pasó a limpieza. ¿Deseas ver el comprobante?'
                  : 'El check-out se completó correctamente y la habitación pasó a limpieza.'}
              </p>
              <div className="d-flex justify-content-end gap-2">
                <button type="button" className="btn btn-secondary btn-sm" onClick={() => responderCheckOutSuccess(false)}>
                  Cancelar
                </button>
                <button type="button" className="btn btn-success btn-sm" onClick={() => responderCheckOutSuccess(true)}>
                  Aceptar
                </button>
              </div>
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* MODAL CHECK-OUT */}
      {habCheckOut && (
        <div className="modal d-block" style={{ backgroundColor: 'rgba(0,0,0,0.8)' }}>
          <div className="modal-dialog modal-dialog-centered">
            <div className="modal-content card-ls border-danger">
              <div className="modal-header border-secondary">
                <h5 className="modal-title fw-bold">Proceso de salida (Check-out) · Hab. {habCheckOut.numero}</h5>
                <button type="button" className="btn-close btn-close-white" onClick={() => setHabCheckOut(null)}></button>
              </div>
              <form onSubmit={confirmarCheckOut}>
                <div className="modal-body">
                  <p className="small text-muted">
                    Al finalizar el check-out se liquidarán los consumos de Room Service pendientes y la habitación pasará automáticamente a <strong>EN LIMPIEZA</strong>.
                  </p>
                  <div className="row g-2">
                    <div className="col-md-6">
                      <label className="form-label small">Mora por tiempo excedido (S/)</label>
                      <input type="number" min="0" step="1" className="form-control form-control-sm" value={formCheckOut.moraAdicional}
                        onChange={(e) => setFormCheckOut({ ...formCheckOut, moraAdicional: e.target.value })} />
                    </div>
                    <div className="col-md-6">
                      <label className="form-label small">Descuento adicional (S/)</label>
                      <input type="number" min="0" step="1" className="form-control form-control-sm" value={formCheckOut.descuentoAdicional}
                        onChange={(e) => setFormCheckOut({ ...formCheckOut, descuentoAdicional: e.target.value })} />
                    </div>
                    <div className="col-md-6">
                      <label className="form-label small">Medio de pago (si hay saldo)</label>
                      <select className="form-select form-select-sm" value={formCheckOut.metodoPago}
                        onChange={(e) => setFormCheckOut({ ...formCheckOut, metodoPago: e.target.value })}>
                        <option value="EFECTIVO">Efectivo</option>
                        <option value="YAPE">Yape</option>
                        <option value="TARJETA">Tarjeta</option>
                      </select>
                    </div>
                    <div className="col-md-6">
                      <label className="form-label small">Comprobante</label>
                      <select className="form-select form-select-sm" value={formCheckOut.tipoComprobante}
                        onChange={(e) => setFormCheckOut({ ...formCheckOut, tipoComprobante: e.target.value })}>
                        <option value="BOLETA">Boleta</option>
                        <option value="TICKET">Ticket</option>
                        <option value="FACTURA">Factura</option>
                      </select>
                    </div>
                  </div>
                </div>
                <div className="modal-footer border-secondary">
                  <button type="button" className="btn btn-secondary btn-sm" onClick={() => setHabCheckOut(null)}>Cancelar</button>
                  <button type="submit" className="btn btn-danger btn-sm px-4">Finalizar Check-out</button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* MODAL COMPROBANTE ELECTRÓNICO */}
      {comprobanteEmitido && (
        <div className="modal d-block" style={{ backgroundColor: 'rgba(0,0,0,0.85)' }}>
          <div className="modal-dialog modal-dialog-centered">
            <div className="modal-content bg-transparent border-0">
              <div className="boleta-ticket shadow-lg">
                <div className="text-center border-bottom pb-2 mb-2">
                  <h5 className="fw-bold mb-0">HOTEL LIMA SUITE</h5>
                  <small>HOSPEDAJE - JACUZZI · RUC: 20000000001</small>
                  <div className="fw-bold mt-2">
                    {comprobanteEmitido.tipo} DE VENTA ELECTRÓNICA<br />
                    NO. {comprobanteEmitido.serie}-{String(comprobanteEmitido.numero).padStart(8, '0')}
                  </div>
                </div>
                <div className="small mb-2">
                  <div><strong>Fecha:</strong> {new Date(comprobanteEmitido.fechaEmision).toLocaleString()}</div>
                  <div><strong>Cliente:</strong> {comprobanteEmitido.pago?.reserva?.cliente?.nombres} {comprobanteEmitido.pago?.reserva?.cliente?.apellidos}</div>
                  <div><strong>Doc:</strong> {comprobanteEmitido.pago?.reserva?.cliente?.nroDocumento}</div>
                  <div><strong>Pago:</strong> {comprobanteEmitido.pago?.metodoPago}</div>
                </div>
                <div className="border-top border-bottom py-2 my-2 d-flex justify-content-between fw-bold">
                  <span>TOTAL PAGADO:</span>
                  <span>S/ {Number(comprobanteEmitido.pago?.monto || 0).toFixed(2)}</span>
                </div>
                <div className="text-center small mt-2">
                  GRACIAS POR SU PREFERENCIA
                </div>
                <div className="d-flex gap-2 mt-3">
                  <button className="btn btn-warning btn-sm w-50 fw-bold" onClick={() => window.print()}>Imprimir</button>
                  <button className="btn btn-dark btn-sm w-50" onClick={() => setComprobanteEmitido(null)}>Cerrar</button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
