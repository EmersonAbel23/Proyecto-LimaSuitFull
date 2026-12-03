import { useEffect, useState } from 'react';
import api from '../api/axiosConfig';

export default function ClientesPage() {
  const [clientes, setClientes] = useState([]);
  const [buscar, setBuscar] = useState('');

  useEffect(() => {
    cargar();
  }, []);

  const cargar = async (q = '') => {
    const res = await api.get(`/recepcion/clientes${q ? `?buscar=${q}` : ''}`);
    setClientes(res.data.datos);
  };

  return (
    <div>
      <div className="d-flex justify-content-between align-items-center mb-4">
        <h2 className="fw-bold mb-0">Directorio de Huéspedes</h2>
        <div className="d-flex gap-2">
          <input type="text" className="form-control form-control-sm" placeholder="Buscar por nombre o DNI..."
            value={buscar} onChange={(e) => { setBuscar(e.target.value); cargar(e.target.value); }} />
        </div>
      </div>
      <div className="card-ls p-4">
        <table className="table table-dark table-hover align-middle mb-0">
          <thead><tr className="text-muted small"><th>Documento</th><th>Nombre Completo</th><th>Celular</th><th>Dirección</th></tr></thead>
          <tbody>
            {clientes.map((c) => (
              <tr key={c.idCliente}>
                <td>{c.tipoDocumento}: <strong>{c.nroDocumento}</strong></td>
                <td>{c.nombres} {c.apellidos}</td>
                <td>{c.telefono || '-'}</td>
                <td className="small text-muted">{c.direccion || '-'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
