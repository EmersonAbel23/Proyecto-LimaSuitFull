import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/axiosConfig';
import { useAuth } from '../context/AuthContext';

export default function DashboardPage() {
  const [resumen, setResumen] = useState(null);
  const [limpiezaPendiente, setLimpiezaPendiente] = useState([]);
  const [ocupadas, setOcupadas] = useState([]);
  const [cajaAbierta, setCajaAbierta] = useState(null);
  const { user } = useAuth();
  const puedeGestionarCaja = user?.rol === 'RECEPCION' || user?.rol === 'ADMINISTRADOR';

  useEffect(() => {
    cargarDatos();
  }, []);

  useEffect(() => {
    if (puedeGestionarCaja) cargarEstadoCaja();
  }, [puedeGestionarCaja]);

  const cargarDatos = async () => {
    try {
      const [resDash, resLimp, resOcup] = await Promise.all([
        api.get('/recepcion/dashboard'),
        api.get('/limpieza/pendientes'),
        api.get('/recepcion/habitaciones/estado/OCUPADA')
      ]);
      setResumen(resDash.data.datos);
      setLimpiezaPendiente(resLimp.data.datos);
      setOcupadas(resOcup.data.datos);
    } catch (err) {
      console.error(err);
    }
  };

  const cargarEstadoCaja = async () => {
    try {
      const respuesta = await api.get('/recepcion/caja/estado');
      setCajaAbierta(Boolean(respuesta.data.datos?.abierta));
    } catch (err) {
      console.error('No se pudo consultar el estado de la caja.', err);
      setCajaAbierta(null);
    }
  };

  return (
    <div>
      <h2 className="fw-bold mb-1">Dashboard Principal</h2>
      <p className="text-muted mb-4">Resumen del estado del hotel en tiempo real.</p>

      {puedeGestionarCaja && (
        <div className="card-ls border-warning p-3 p-md-4 mb-4">
          <div className="d-flex flex-column flex-sm-row align-items-sm-center justify-content-between gap-3">
            <div className="d-flex align-items-center gap-3">
              <i className="bi bi-safe2 text-gold fs-2" aria-hidden="true"></i>
              <div>
                <h5 className="fw-bold mb-1">Caja de turno</h5>
                <p className="text-muted small mb-0">
                  {cajaAbierta === null
                    ? 'No se pudo confirmar el estado de la caja.'
                    : cajaAbierta
                    ? 'Caja aperturada. Recepción puede usar el turno activo.'
                    : 'Caja cerrada. Apertúrala antes de registrar check-ins.'}
                </p>
              </div>
            </div>
            <Link to="/caja" className="btn btn-gold px-4">
              <i className="bi bi-cash-stack me-2" aria-hidden="true"></i>
              {cajaAbierta ? 'Revisar caja aperturada' : 'Aperturar / revisar caja'}
            </Link>
          </div>
        </div>
      )}

      {/* Tarjetas KPI */}
      <div className="row g-3 mb-4">
        <div className="col-sm-6 col-xl-3">
          <div className="card-ls p-4 text-center">
            <i className="bi bi-door-open text-success fs-3 mb-2 d-block"></i>
            <span className="text-muted small">Habitaciones libres</span>
            <h1 className="fw-bold mt-1 mb-0">{resumen?.habitacionesLibres ?? '-'}</h1>
          </div>
        </div>
        <div className="col-sm-6 col-xl-3">
          <div className="card-ls p-4 text-center">
            <i className="bi bi-calendar-event text-warning fs-3 mb-2 d-block"></i>
            <span className="text-muted small">Reservas pendientes</span>
            <h1 className="fw-bold mt-1 mb-0">{resumen?.reservasPendientes ?? '-'}</h1>
          </div>
        </div>
        <div className="col-sm-6 col-xl-3">
          <div className="card-ls p-4 text-center">
            <i className="bi bi-people text-info fs-3 mb-2 d-block"></i>
            <span className="text-muted small">Habitaciones ocupadas</span>
            <h1 className="fw-bold mt-1 mb-0">{resumen?.habitacionesOcupadas ?? '-'}</h1>
          </div>
        </div>
        <div className="col-sm-6 col-xl-3">
          <div className="card-ls p-4 text-center">
            <i className="bi bi-currency-dollar text-danger fs-3 mb-2 d-block"></i>
            <span className="text-muted small">Ingresos turno hoy</span>
            <h1 className="fw-bold mt-1 mb-0">
              S/ {Number(resumen?.ingresosTurnoActual || 0).toFixed(2)}
            </h1>
          </div>
        </div>
      </div>

      {/* Paneles inferiores */}
      <div className="row g-4">
        <div className="col-lg-6">
          <div className="card-ls p-4 h-100">
            <div className="d-flex justify-content-between align-items-center mb-3">
              <h5 className="fw-bold mb-0">Habitaciones ocupadas activas</h5>
              <Link to="/recepcion" className="btn btn-sm btn-outline-gold">Ir a Recepción</Link>
            </div>
            {ocupadas.length === 0 ? (
              <p className="text-muted small mb-0">No hay habitaciones ocupadas en este momento.</p>
            ) : (
              <ul className="list-group list-group-flush">
                {ocupadas.map((h) => (
                  <li key={h.idHabitacion} className="list-group-item bg-transparent text-light d-flex justify-content-between px-0 border-secondary border-opacity-25">
                    <span><strong>Habitación {h.numero}</strong> · {h.tipoHabitacion?.nombre}</span>
                    <span className="text-danger fw-semibold">Ocupada</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        <div className="col-lg-6">
          <div className="card-ls p-4 h-100">
            <div className="d-flex justify-content-between align-items-center mb-3">
              <h5 className="fw-bold mb-0">Limpieza pendiente</h5>
              <Link to="/limpieza" className="btn btn-sm btn-outline-gold">Gestionar</Link>
            </div>
            {limpiezaPendiente.length === 0 ? (
              <p className="text-muted small mb-0">Todas las habitaciones están limpias.</p>
            ) : (
              <ul className="list-group list-group-flush">
                {limpiezaPendiente.map((h) => (
                  <li key={h.idHabitacion} className="list-group-item bg-transparent text-light d-flex justify-content-between px-0 border-secondary border-opacity-25">
                    <span><strong>Habitación {h.numero}</strong></span>
                    <span className="text-primary fw-semibold">{h.tipoHabitacion?.nombre}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
