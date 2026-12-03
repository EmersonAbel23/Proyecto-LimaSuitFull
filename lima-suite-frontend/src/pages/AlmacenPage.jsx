import { useEffect, useState } from 'react';
import api from '../api/axiosConfig';

export default function AlmacenPage() {
  const [productos, setProductos] = useState([]);
  const [form, setForm] = useState({ nombre: '', categoria: 'BEBIDAS', unidadMedida: 'UND', precioVenta: '', stockActual: '', stockMinimo: '5' });
  const [mensaje, setMensaje] = useState('');

  useEffect(() => {
    cargarProductos();
  }, []);

  const cargarProductos = async () => {
    const res = await api.get('/recepcion/almacen/productos');
    setProductos(res.data.datos);
  };

  const crearProducto = async (e) => {
    e.preventDefault();
    await api.post('/recepcion/almacen/productos', {
      ...form,
      precioVenta: Number(form.precioVenta),
      stockActual: Number(form.stockActual),
      stockMinimo: Number(form.stockMinimo)
    });
    setMensaje('Producto registrado en almacén.');
    setForm({ nombre: '', categoria: 'BEBIDAS', unidadMedida: 'UND', precioVenta: '', stockActual: '', stockMinimo: '5' });
    cargarProductos();
  };

  return (
    <div>
      {mensaje && <div className="alert alert-success py-2">{mensaje}</div>}
      <h2 className="fw-bold mb-1">Productos</h2>
      <p className="text-muted mb-4">Gestión de productos para huéspedes y suministros del hotel.</p>

      <div className="row g-4">
        <div className="col-lg-4">
          <div className="card-ls p-4">
            <h6 className="fw-bold text-gold mb-3">REGISTRAR PRODUCTO</h6>
            <form onSubmit={crearProducto}>
              <div className="mb-2">
                <label className="form-label small">Nombre</label>
                <input type="text" className="form-control form-control-sm" required value={form.nombre} onChange={(e) => setForm({ ...form, nombre: e.target.value })} />
              </div>
              <div className="row g-2 mb-2">
                <div className="col-6">
                  <label className="form-label small">Categoría</label>
                  <select className="form-select form-select-sm" value={form.categoria} onChange={(e) => setForm({ ...form, categoria: e.target.value })}>
                    <option value="BEBIDAS">Bebidas</option>
                    <option value="SNACKS">Snacks</option>
                    <option value="LIMPIEZA">Limpieza</option>
                    <option value="AMENIDADES">Amenidades</option>
                  </select>
                </div>
                <div className="col-6">
                  <label className="form-label small">Unidad</label>
                  <input type="text" className="form-control form-control-sm" value={form.unidadMedida} onChange={(e) => setForm({ ...form, unidadMedida: e.target.value })} />
                </div>
              </div>
              <div className="row g-2 mb-3">
                <div className="col-4">
                  <label className="form-label small">Precio (S/)</label>
                  <input type="number" step="0.5" min="0" className="form-control form-control-sm" required value={form.precioVenta} onChange={(e) => setForm({ ...form, precioVenta: e.target.value })} />
                </div>
                <div className="col-4">
                  <label className="form-label small">Stock</label>
                  <input type="number" min="0" className="form-control form-control-sm" required value={form.stockActual} onChange={(e) => setForm({ ...form, stockActual: e.target.value })} />
                </div>
                <div className="col-4">
                  <label className="form-label small">Mínimo</label>
                  <input type="number" min="1" className="form-control form-control-sm" required value={form.stockMinimo} onChange={(e) => setForm({ ...form, stockMinimo: e.target.value })} />
                </div>
              </div>
              <button type="submit" className="btn btn-gold btn-sm w-100">Registrar producto</button>
            </form>
          </div>
        </div>

        <div className="col-lg-8">
          <div className="card-ls p-4">
            <h6 className="fw-bold text-gold mb-3">LISTA DE PRODUCTOS</h6>
            <div className="table-responsive">
              <table className="table table-dark table-hover align-middle mb-0">
                <thead>
                  <tr className="text-muted small">
                    <th>Producto</th>
                    <th>Categoría</th>
                    <th>Precio Venta</th>
                    <th>Stock Actual</th>
                    <th>Estado</th>
                  </tr>
                </thead>
                <tbody>
                  {productos.map((p) => {
                    const bajo = Number(p.stockActual) <= Number(p.stockMinimo);
                    return (
                      <tr key={p.idProducto}>
                        <td className="fw-semibold">{p.nombre}</td>
                        <td><span className="badge bg-secondary">{p.categoria}</span></td>
                        <td>S/ {Number(p.precioVenta).toFixed(2)}</td>
                        <td className="fw-bold">{p.stockActual} {p.unidadMedida}</td>
                        <td>
                          {bajo
                            ? <span className="badge bg-danger">Stock Bajo</span>
                            : <span className="badge bg-success">Óptimo</span>}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
