import { Fragment, useEffect, useState } from 'react';
import api from '../api/axiosConfig';

const formatoMonto = (monto) => `S/ ${Number(monto || 0).toFixed(2)}`;

const formatoFechaHora = (valor) => {
  if (!valor) return '—';
  const fecha = new Date(valor);
  return Number.isNaN(fecha.getTime())
    ? String(valor)
    : fecha.toLocaleString('es-PE', { dateStyle: 'short', timeStyle: 'short' });
};

export default function CajaPage() {
  const [cajaAbierta, setCajaAbierta] = useState(false);
  const [arqueo, setArqueo] = useState(null);
  const [movimientos, setMovimientos] = useState([]);
  const [historialCheckouts, setHistorialCheckouts] = useState([]);
  const [checkoutExpandido, setCheckoutExpandido] = useState(null);
  const [cargandoHistorial, setCargandoHistorial] = useState(false);
  const [errorHistorial, setErrorHistorial] = useState('');
  const [montoApertura, setMontoApertura] = useState('100');
  const [showEgreso, setShowEgreso] = useState(false);
  const [showCierre, setShowCierre] = useState(false);
  const [formMov, setFormMov] = useState({ tipo: 'EGRESO', monto: '', concepto: '' });
  const [montoFisico, setMontoFisico] = useState('');
  const [yapeVerificado, setYapeVerificado] = useState('');
  const [mensaje, setMensaje] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    cargarEstadoCaja();
    cargarHistorialCheckouts();
  }, []);

  const cargarEstadoCaja = async () => {
    try {
      const resEstado = await api.get('/recepcion/caja/estado');
      const abierta = Boolean(resEstado.data.datos?.abierta);
      setCajaAbierta(abierta);
      if (!abierta) {
        setArqueo(null);
        setMovimientos([]);
        setError('');
        return;
      }

      setError('');
      const resArqueo = await api.get('/recepcion/caja/arqueo');
      setArqueo(resArqueo.data.datos);
      try {
        const resMov = await api.get('/recepcion/caja/movimientos');
        setMovimientos(resMov.data.datos || []);
      } catch (err) {
        setMovimientos([]);
        setError(err.response?.data?.mensaje || 'La caja está abierta, pero no se pudieron cargar sus movimientos.');
      }
    } catch (err) {
      setError(err.response?.data?.mensaje || 'No se pudo consultar el estado de la caja.');
    }
  };

  const cargarHistorialCheckouts = async () => {
    setCargandoHistorial(true);
    setErrorHistorial('');
    try {
      const res = await api.get('/recepcion/caja/historial-checkouts');
      setHistorialCheckouts(res.data.datos || []);
    } catch (err) {
      setErrorHistorial(err.response?.data?.mensaje || 'No se pudo cargar el historial de check-outs.');
    } finally {
      setCargandoHistorial(false);
    }
  };

  const handleAbrirCaja = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await api.post('/recepcion/caja/abrir', {
        montoApertura: Number(montoApertura),
        observaciones: 'Apertura de turno'
      });
      setMensaje('Caja de turno aperturada correctamente.');
      cargarEstadoCaja();
    } catch (err) {
      setError(err.response?.data?.mensaje || 'Error al abrir caja.');
    }
  };

  const handleRegistrarMovimiento = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await api.post('/recepcion/caja/movimientos', {
        tipo: formMov.tipo,
        monto: Number(formMov.monto),
        concepto: formMov.concepto
      });
      setMensaje('Movimiento registrado en caja.');
      setShowEgreso(false);
      setFormMov({ tipo: 'EGRESO', monto: '', concepto: '' });
      cargarEstadoCaja();
    } catch (err) {
      setError(err.response?.data?.mensaje || 'Error al registrar movimiento.');
    }
  };

  const handleCerrarCaja = async (e) => {
    e.preventDefault();
    setError('');
    if (montoFisico === '' || !Number.isFinite(Number(montoFisico)) || Number(montoFisico) < 0) {
      setError('Ingresa el monto total de efectivo contado.');
      return;
    }
    if (yapeVerificado === '' || !Number.isFinite(Number(yapeVerificado)) || Number(yapeVerificado) < 0) {
      setError('Ingresa el monto verificado en Yape. Si no hubo movimientos, ingresa 0.00.');
      return;
    }

    try {
      await api.post('/recepcion/caja/cerrar', {
        montoCierreFisico: Number(montoFisico).toFixed(2),
        montoYapeVerificado: Number(yapeVerificado).toFixed(2),
      });
      const diferenciaYapeActual = Number(yapeVerificado) - Number(arqueo?.ingresosYape || 0);
      setMensaje(Math.abs(diferencia) < 0.005 && Math.abs(diferenciaYapeActual) < 0.005
        ? 'Cierre completado: efectivo y Yape conciliados.'
        : 'Cierre completado. Se registraron las diferencias de efectivo y/o Yape.');
      setShowCierre(false);
      cargarEstadoCaja();
    } catch (err) {
      setError(err.response?.data?.mensaje || 'Error al cerrar caja.');
    }
  };

  const diferencia = montoFisico === ''
    ? null
    : Number(montoFisico) - Number(arqueo?.efectivoEsperado || 0);
  const diferenciaYape = yapeVerificado === ''
    ? null
    : Number(yapeVerificado) - Number(arqueo?.ingresosYape || 0);
  const abrirModalCierre = () => {
    setMontoFisico('');
    setYapeVerificado('');
    setError('');
    setShowCierre(true);
  };
  const movimientosVisibles = arqueo
    ? [{
        idMovimientoCaja: `apertura-${arqueo.idCajaTurno}`,
        tipo: 'APERTURA',
        monto: arqueo.montoApertura,
        concepto: 'Saldo inicial de apertura',
        fechaHora: arqueo.fechaApertura
      }, ...movimientos]
    : movimientos;

  return (
    <div>
      {mensaje && <div className="alert alert-success py-2">{mensaje}</div>}
      {error && <div className="alert alert-danger py-2">{error}</div>}

      <div className="d-flex justify-content-between align-items-center mb-4">
        <div>
          <h2 className="fw-bold mb-0">Caja</h2>
          <p className="text-muted mb-0">Control de ingresos, egresos y cierre del turno</p>
        </div>
        {cajaAbierta && (
          <div className="d-flex gap-2">
            <button className="btn btn-danger btn-sm fw-semibold" onClick={() => setShowEgreso(true)}>
              - Registrar movimiento
            </button>
            <button className="btn btn-gold btn-sm px-3" onClick={abrirModalCierre}>
              Cerrar caja
            </button>
          </div>
        )}
      </div>

      {!cajaAbierta ? (
        <div className="card-ls p-5 text-center mx-auto" style={{ maxWidth: '460px' }}>
          <i className="bi bi-safe2 text-gold fs-1 mb-3 d-block"></i>
          <h4 className="fw-bold">Caja cerrada</h4>
          <p className="text-muted small mb-4">
            Para registrar check-ins, cobros o movimientos en recepción debes aperturar primero tu turno de caja.
          </p>
          <form onSubmit={handleAbrirCaja}>
            <div className="mb-3 text-start">
              <label className="form-label small">Monto inicial en efectivo (S/)</label>
              <input type="number" min="0" step="0.5" className="form-control" required
                value={montoApertura} onChange={(e) => setMontoApertura(e.target.value)} />
            </div>
            <button type="submit" className="btn btn-gold w-100">Aperturar Caja de Turno</button>
          </form>
        </div>
      ) : (
        <>
          {/* KPIs de Caja */}
          <div className="row g-3 mb-4">
            <div className="col-sm-6 col-xl-3">
              <div className="card-ls p-3">
                <small className="text-muted">Monto inicial</small>
                <h3 className="fw-bold mb-0 mt-1">S/ {Number(arqueo?.montoApertura || 0).toFixed(2)}</h3>
              </div>
            </div>
            <div className="col-sm-6 col-xl-3">
              <div className="card-ls p-3">
                <small className="text-muted">Ingresos hoy</small>
                <h3 className="fw-bold text-success mb-0 mt-1">S/ {Number(arqueo?.totalIngresos || 0).toFixed(2)}</h3>
              </div>
            </div>
            <div className="col-sm-6 col-xl-3">
              <div className="card-ls p-3">
                <small className="text-muted">Egresos hoy</small>
                <h3 className="fw-bold text-danger mb-0 mt-1">S/ {Number(arqueo?.totalEgresos || 0).toFixed(2)}</h3>
              </div>
            </div>
            <div className="col-sm-6 col-xl-3">
              <div className="card-ls p-3 border-warning">
                <small className="text-muted">Efectivo esperado en caja</small>
                <h3 className="fw-bold text-gold mb-0 mt-1">S/ {Number(arqueo?.efectivoEsperado || 0).toFixed(2)}</h3>
              </div>
            </div>
          </div>

          <div className="row g-4">
            <div className="col-lg-8">
              <div className="card-ls p-4">
                <h6 className="fw-bold mb-3">MOVIMIENTOS DEL TURNO</h6>
                <div className="table-responsive">
                  <table className="table table-dark table-hover align-middle mb-0">
                    <thead>
                      <tr className="text-muted small">
                        <th>Hora</th>
                        <th>Tipo</th>
                        <th>Detalle</th>
                        <th className="text-end">Monto</th>
                      </tr>
                    </thead>
                    <tbody>
                      {movimientosVisibles.length === 0 ? (
                        <tr><td colSpan="4" className="text-center text-muted py-3">Sin movimientos registrados aún.</td></tr>
                      ) : (
                        movimientosVisibles.map((m) => (
                          <tr key={m.idMovimientoCaja}>
                            <td className="small">{new Date(m.fechaHora).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</td>
                            <td>
                              <span className={`badge ${m.tipo === 'INGRESO' ? 'bg-success' : m.tipo === 'APERTURA' ? 'bg-primary' : 'bg-danger'}`}>
                                {m.tipo === 'APERTURA' ? 'APERTURA' : m.tipo}
                              </span>
                            </td>
                            <td>{m.concepto}</td>
                            <td className={`text-end fw-bold ${m.tipo === 'INGRESO' ? 'text-success' : m.tipo === 'APERTURA' ? 'text-gold' : 'text-danger'}`}>
                              {m.tipo === 'INGRESO' ? '+' : m.tipo === 'EGRESO' ? '-' : ''} S/ {Number(m.monto).toFixed(2)}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>

            <div className="col-lg-4">
              <div className="card-ls p-4">
                <h6 className="fw-bold mb-3">INGRESOS POR MEDIO DE PAGO</h6>
                <div className="d-flex justify-content-between mb-2">
                  <span>Efectivo</span>
                  <strong className="text-gold">S/ {Number(arqueo?.ingresosEfectivo || 0).toFixed(2)}</strong>
                </div>
                <div className="d-flex justify-content-between mb-2">
                  <span>Yape</span>
                  <strong className="text-gold">S/ {Number(arqueo?.ingresosYape || 0).toFixed(2)}</strong>
                </div>
                <div className="d-flex justify-content-between mb-2">
                  <span>Transferencia</span>
                  <strong className="text-gold">{formatoMonto(arqueo?.ingresosTransferencia)}</strong>
                </div>
                <div className="d-flex justify-content-between">
                  <span>Tarjeta</span>
                  <strong className="text-gold">{formatoMonto(arqueo?.ingresosTarjeta)}</strong>
                </div>
              </div>
            </div>
          </div>
        </>
      )}

      <section className="card-ls p-3 p-md-4 mt-4">
        <div className="d-flex flex-column flex-sm-row justify-content-between align-items-sm-center gap-2 mb-3">
          <div>
            <h5 className="fw-bold mb-1">Historial de check-outs y consumos</h5>
            <p className="text-muted small mb-0">Consulta las salidas registradas y los productos adicionales cargados a cada huésped.</p>
          </div>
          <button type="button" className="btn btn-sm btn-outline-gold" onClick={cargarHistorialCheckouts} disabled={cargandoHistorial}>
            <i className={`bi ${cargandoHistorial ? 'bi-arrow-repeat' : 'bi-arrow-clockwise'} me-1`} aria-hidden="true"></i>
            {cargandoHistorial ? 'Actualizando...' : 'Actualizar historial'}
          </button>
        </div>

        {errorHistorial && <div className="alert alert-danger py-2" role="alert">{errorHistorial}</div>}

        <div className="table-responsive">
          <table className="table table-dark table-hover align-middle mb-0">
            <thead>
              <tr className="text-muted small">
                <th>Fecha de checkout</th>
                <th>Huésped</th>
                <th>Habitación</th>
                <th>Productos adicionales</th>
                <th className="text-end">Cobrado al checkout</th>
                <th>Detalle</th>
              </tr>
            </thead>
            <tbody>
              {cargandoHistorial && historialCheckouts.length === 0 ? (
                <tr><td colSpan="6" className="text-center text-muted py-3">Cargando historial...</td></tr>
              ) : historialCheckouts.length === 0 ? (
                <tr><td colSpan="6" className="text-center text-muted py-3">Todavía no hay check-outs registrados.</td></tr>
              ) : historialCheckouts.map((checkout) => {
                const expandido = checkoutExpandido === checkout.idReserva;
                return (
                  <Fragment key={checkout.idReserva}>
                    <tr>
                      <td className="small">{formatoFechaHora(checkout.checkoutReal)}</td>
                      <td>
                        <div className="fw-semibold">{checkout.huesped}</div>
                        <small className="text-muted">Doc. {checkout.documento}</small>
                      </td>
                      <td>{checkout.habitacion}</td>
                      <td>
                        {checkout.productos?.length
                          ? `${checkout.productos.length} ítem(s) · ${formatoMonto(checkout.totalConsumos)}`
                          : 'Sin consumos'}
                      </td>
                      <td className="text-end fw-bold text-success">{formatoMonto(checkout.cobradoEnCheckout)}</td>
                      <td>
                        <button
                          type="button"
                          className="btn btn-sm btn-outline-gold"
                          onClick={() => setCheckoutExpandido(expandido ? null : checkout.idReserva)}
                          aria-expanded={expandido}
                        >
                          {expandido ? 'Ocultar' : 'Ver detalle'}
                        </button>
                      </td>
                    </tr>
                    {expandido && (
                      <tr key={`${checkout.idReserva}-detalle`}>
                        <td colSpan="6">
                          <div className="card-ls p-3">
                            <div className="d-flex flex-wrap gap-3 justify-content-between mb-3">
                              <span><strong>Reserva:</strong> #{checkout.idReserva}</span>
                              <span><strong>Ingreso:</strong> {formatoFechaHora(checkout.checkinReal)}</span>
                              <span><strong>Total pagado en la estadía:</strong> {formatoMonto(checkout.totalPagado)}</span>
                            </div>
                            <h6 className="fw-bold">Productos adicionales del huésped</h6>
                            {checkout.productos?.length ? (
                              <div className="table-responsive mb-3">
                                <table className="table table-dark table-sm align-middle mb-0">
                                  <thead>
                                    <tr className="text-muted small">
                                      <th>Fecha</th><th>Producto</th><th>Cantidad</th><th className="text-end">Precio unitario</th><th className="text-end">Subtotal</th>
                                    </tr>
                                  </thead>
                                  <tbody>
                                    {checkout.productos.map((producto, index) => (
                                      <tr key={`${producto.idPedido}-${producto.nombre}-${index}`}>
                                        <td className="small">{formatoFechaHora(producto.fechaHora)}</td>
                                        <td>{producto.nombre}</td>
                                        <td>{Number(producto.cantidad).toLocaleString('es-PE')} {producto.unidadMedida}</td>
                                        <td className="text-end">{formatoMonto(producto.precioUnitario)}</td>
                                        <td className="text-end">{formatoMonto(producto.subtotal)}</td>
                                      </tr>
                                    ))}
                                    <tr className="fw-bold">
                                      <td colSpan="4" className="text-end">Total de consumos</td>
                                      <td className="text-end text-gold">{formatoMonto(checkout.totalConsumos)}</td>
                                    </tr>
                                  </tbody>
                                </table>
                              </div>
                            ) : (
                              <p className="text-muted small">Este huésped no registró productos adicionales.</p>
                            )}

                            <h6 className="fw-bold">Pagos de la estadía</h6>
                            {checkout.pagos?.length ? (
                              <div className="table-responsive">
                                <table className="table table-dark table-sm align-middle mb-0">
                                  <thead>
                                    <tr className="text-muted small"><th>Fecha</th><th>Método</th><th className="text-end">Monto</th></tr>
                                  </thead>
                                  <tbody>
                                    {checkout.pagos.map((pago, index) => (
                                      <tr key={`${checkout.idReserva}-pago-${index}`}>
                                        <td>{formatoFechaHora(pago.fechaHora)}</td>
                                        <td>{pago.metodoPago}</td>
                                        <td className="text-end">{formatoMonto(pago.monto)}</td>
                                      </tr>
                                    ))}
                                  </tbody>
                                </table>
                              </div>
                            ) : (
                              <p className="text-muted small mb-0">No hay pagos registrados para esta estadía.</p>
                            )}
                          </div>
                        </td>
                      </tr>
                    )}
                  </Fragment>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* Modal Movimiento */}
      {showEgreso && (
        <div className="modal d-block" style={{ backgroundColor: 'rgba(0,0,0,0.8)' }}>
          <div className="modal-dialog modal-dialog-centered">
            <div className="modal-content card-ls">
              <div className="modal-header border-secondary">
                <h5 className="modal-title fw-bold">Registrar movimiento de caja</h5>
                <button type="button" className="btn-close btn-close-white" onClick={() => setShowEgreso(false)}></button>
              </div>
              <form onSubmit={handleRegistrarMovimiento}>
                <div className="modal-body">
                  <div className="mb-3">
                    <label className="form-label small">Tipo</label>
                    <select className="form-select" value={formMov.tipo} onChange={(e) => setFormMov({ ...formMov, tipo: e.target.value })}>
                      <option value="EGRESO">Egreso (Gasto / Compra menor)</option>
                      <option value="INGRESO">Ingreso adicional</option>
                    </select>
                  </div>
                  <div className="mb-3">
                    <label className="form-label small">Monto (S/)</label>
                    <input type="number" step="0.1" min="0.1" className="form-control" required
                      value={formMov.monto} onChange={(e) => setFormMov({ ...formMov, monto: e.target.value })} />
                  </div>
                  <div className="mb-2">
                    <label className="form-label small">Concepto / Detalle</label>
                    <input type="text" className="form-control" required placeholder="Ej: Compra de insumos de limpieza"
                      value={formMov.concepto} onChange={(e) => setFormMov({ ...formMov, concepto: e.target.value })} />
                  </div>
                </div>
                <div className="modal-footer border-secondary">
                  <button type="button" className="btn btn-secondary btn-sm" onClick={() => setShowEgreso(false)}>Cancelar</button>
                  <button type="submit" className="btn btn-gold btn-sm">Guardar</button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Modal Cierre de Caja (Arqueo) */}
      {showCierre && arqueo && (
        <div className="modal d-block" style={{ backgroundColor: 'rgba(0,0,0,0.8)' }}>
          <div className="modal-dialog modal-dialog-centered modal-dialog-scrollable">
            <div className="modal-content card-ls">
              <div className="modal-header border-secondary">
                <h5 className="modal-title fw-bold">Cierre de caja (arqueo)</h5>
                <button type="button" className="btn-close btn-close-white" onClick={() => setShowCierre(false)}></button>
              </div>
              <form onSubmit={handleCerrarCaja} className="d-flex flex-column flex-grow-1 overflow-hidden" style={{ minHeight: 0 }}>
                {error && <div className="alert alert-danger mx-3 mt-3 mb-0 py-2" role="alert">{error}</div>}
                <div className="modal-body flex-grow-1 overflow-y-auto" style={{ minHeight: 0 }}>
                  <div className="mb-4">
                    <div className="d-flex justify-content-between align-items-center mb-2">
                      <label className="form-label fw-semibold mb-0" htmlFor="monto-efectivo-contado">Efectivo contado (S/)</label>
                      <span className="small text-muted">Esperado: {formatoMonto(arqueo.efectivoEsperado)}</span>
                    </div>
                    <input
                      id="monto-efectivo-contado"
                      type="number"
                      min="0"
                      step="0.01"
                      inputMode="decimal"
                      className="form-control"
                      value={montoFisico}
                      onChange={(e) => setMontoFisico(e.target.value)}
                      placeholder="Ingresa el total de efectivo contado"
                      required
                    />
                    {diferencia !== null && (
                      <div className={`alert text-center fw-bold py-2 mt-2 mb-0 ${Math.abs(diferencia) < 0.005 ? 'alert-success' : 'alert-warning'}`}>
                        {Math.abs(diferencia) < 0.005
                          ? 'Efectivo cuadra'
                          : diferencia < 0
                          ? `Faltante de efectivo: ${formatoMonto(Math.abs(diferencia))}`
                          : `Sobrante de efectivo: ${formatoMonto(diferencia)}`}
                      </div>
                    )}
                  </div>

                  <div>
                    <div className="d-flex justify-content-between align-items-center mb-2">
                      <label className="form-label fw-semibold mb-0" htmlFor="monto-yape-verificado">Monto verificado en Yape (S/)</label>
                      <span className="small text-muted">Registrado: {formatoMonto(arqueo.ingresosYape)}</span>
                    </div>
                    <input
                      id="monto-yape-verificado"
                      type="number"
                      min="0"
                      step="0.01"
                      inputMode="decimal"
                      className="form-control"
                      value={yapeVerificado}
                      onChange={(e) => setYapeVerificado(e.target.value)}
                      placeholder="Ingresa el monto confirmado en Yape"
                      required
                    />
                    {diferenciaYape !== null && (
                      <div className={`alert text-center fw-bold py-2 mt-2 mb-0 ${Math.abs(diferenciaYape) < 0.005 ? 'alert-success' : 'alert-warning'}`}>
                        {Math.abs(diferenciaYape) < 0.005
                          ? 'Yape cuadra'
                          : diferenciaYape < 0
                          ? `Faltante en Yape: ${formatoMonto(Math.abs(diferenciaYape))}`
                          : `Sobrante en Yape: ${formatoMonto(diferenciaYape)}`}
                      </div>
                    )}
                  </div>
                </div>
                <div className="modal-footer border-secondary flex-shrink-0">
                  <button type="button" className="btn btn-secondary btn-sm" onClick={() => setShowCierre(false)}>Cancelar</button>
                  <button type="submit" className="btn btn-gold btn-sm">Confirmar cierre</button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
