import { useEffect, useState } from 'react';
import api from '../api/axiosConfig';

export default function LimpiezaPage() {
  const [pendientes, setPendientes] = useState([]);
  const [historial, setHistorial] = useState([]);
  const [mensaje, setMensaje] = useState('');

  useEffect(() => {
    cargarDatos();
  }, []);

  const cargarDatos = async () => {
    try {
      const [resPend, resHist] = await Promise.all([
        api.get('/limpieza/pendientes'),
        api.get('/limpieza/historial')
      ]);
      setPendientes(resPend.data.datos);
      setHistorial(resHist.data.datos);
    } catch (err) {
      console.error(err);
    }
  };

  const atenderHabitacion = async (idHabitacion, estadoResultante) => {
    const observacion = estadoResultante === 'BLOQUEADA'
      ? prompt('Describe la avería o incidencia encontrada:')
      : 'Limpieza y desinfección completada';

    if (estadoResultante === 'BLOQUEADA' && !observacion) return;

    try {
      await api.post('/limpieza/registrar', { idHabitacion, estadoResultante, observacion });
      setMensaje(`Habitación actualizada a ${estadoResultante === 'LIMPIA' ? 'LIBRE' : 'BLOQUEADA'}.`);
      cargarDatos();
    } catch (err) {
      alert(err.response?.data?.mensaje || 'Error al registrar limpieza.');
    }
  };

  return (
    <div>
      {mensaje && <div className="alert alert-success py-2">{mensaje}</div>}
      <h2 className="fw-bold mb-1">Control de Limpieza</h2>
      <p className="text-muted mb-4">Habitaciones pendientes de acondicionamiento y reporte de incidencias.</p>

      <div className="row g-3 mb-4">
        {pendientes.length === 0 ? (
          <div className="col-12">
            <div className="card-ls p-4 text-center text-muted">No hay habitaciones pendientes de limpieza.</div>
          </div>
        ) : (
          pendientes.map((h) => (
            <div key={h.idHabitacion} className="col-md-4">
              <div className="room-card room-EN_LIMPIEZA p-3">
                <div className="text-center mb-3">
                  <span className="badge bg-primary mb-2">EN LIMPIEZA</span>
                  <h3 className="fw-bold mb-0">Habitación {h.numero}</h3>
                  <small className="text-muted">Piso {h.piso} · {h.tipoHabitacion?.nombre}</small>
                </div>
                <div className="d-flex gap-2">
                  <button className="btn btn-success btn-sm w-100" onClick={() => atenderHabitacion(h.idHabitacion, 'LIMPIA')}>
                    Marcar Limpia
                  </button>
                  <button className="btn btn-outline-warning btn-sm" onClick={() => atenderHabitacion(h.idHabitacion, 'BLOQUEADA')} title="Reportar avería">
                    <i className="bi bi-exclamation-triangle"></i>
                  </button>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      <div className="card-ls p-4">
        <h6 className="fw-bold text-gold mb-3">HISTORIAL RECIENTE DE LIMPIEZA</h6>
        <div className="table-responsive">
          <table className="table table-dark table-sm align-middle mb-0">
            <thead>
              <tr className="text-muted">
                <th>Fecha/Hora</th>
                <th>Habitación</th>
                <th>Responsable</th>
                <th>Resultado</th>
                <th>Observación</th>
              </tr>
            </thead>
            <tbody>
              {historial.map((reg) => (
                <tr key={reg.idRegistroLimpieza}>
                  <td>{new Date(reg.fechaHora).toLocaleString()}</td>
                  <td className="fw-bold">{reg.habitacion?.numero}</td>
                  <td>{reg.empleado?.nombres} {reg.empleado?.apellidos}</td>
                  <td><span className="badge bg-secondary">{reg.estadoResultante}</span></td>
                  <td className="small text-muted">{reg.observacion}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
