import { useEffect, useState } from 'react';
import api from '../api/axiosConfig';

export default function HabitacionesAdminPage() {
  const [habitaciones, setHabitaciones] = useState([]);
  const [tipos, setTipos] = useState([]);
  const [form, setForm] = useState({ numero: '', piso: 1, idTipoHabitacion: '' });

  useEffect(() => {
    cargar();
  }, []);

  const cargar = async () => {
    const [h, t] = await Promise.all([api.get('/recepcion/habitaciones'), api.get('/recepcion/habitaciones/tipos')]);
    setHabitaciones(h.data.datos);
    setTipos(t.data.datos);
    if (t.data.datos.length > 0 && !form.idTipoHabitacion) {
      setForm((prev) => ({ ...prev, idTipoHabitacion: t.data.datos[0].idTipoHabitacion }));
    }
  };

  const crear = async (e) => {
    e.preventDefault();
    await api.post('/recepcion/habitaciones', { ...form, piso: Number(form.piso), idTipoHabitacion: Number(form.idTipoHabitacion) });
    setForm({ ...form, numero: '' });
    cargar();
  };

  return (
    <div>
      <h2 className="fw-bold mb-4">Catálogo de Habitaciones</h2>
      <div className="row g-4">
        <div className="col-md-4">
          <div className="card-ls p-4">
            <h6 className="fw-bold text-gold mb-3">NUEVA HABITACIÓN</h6>
            <form onSubmit={crear}>
              <div className="mb-2">
                <label className="form-label small">Número</label>
                <input type="text" className="form-control form-control-sm" required placeholder="Ej: 301" value={form.numero} onChange={(e) => setForm({ ...form, numero: e.target.value })} />
              </div>
              <div className="mb-2">
                <label className="form-label small">Piso</label>
                <input type="number" min="1" className="form-control form-control-sm" required value={form.piso} onChange={(e) => setForm({ ...form, piso: e.target.value })} />
              </div>
              <div className="mb-3">
                <label className="form-label small">Tipo / Tarifa</label>
                <select className="form-select form-select-sm" value={form.idTipoHabitacion} onChange={(e) => setForm({ ...form, idTipoHabitacion: e.target.value })}>
                  {tipos.map((t) => (
                    <option key={t.idTipoHabitacion} value={t.idTipoHabitacion}>{t.nombre} - S/ {t.tarifaBase}</option>
                  ))}
                </select>
              </div>
              <button type="submit" className="btn btn-gold btn-sm w-100">Guardar habitación</button>
            </form>
          </div>
        </div>
        <div className="col-md-8">
          <div className="card-ls p-4">
            <table className="table table-dark table-sm align-middle mb-0">
              <thead><tr className="text-muted"><th>N°</th><th>Piso</th><th>Tipo</th><th>Tarifa</th><th>Estado</th></tr></thead>
              <tbody>
                {habitaciones.map((h) => (
                  <tr key={h.idHabitacion}>
                    <td className="fw-bold">{h.numero}</td>
                    <td>Piso {h.piso}</td>
                    <td>{h.tipoHabitacion?.nombre}</td>
                    <td className="text-gold">S/ {Number(h.tipoHabitacion?.tarifaBase).toFixed(2)}</td>
                    <td><span className="badge bg-secondary">{h.estado}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
