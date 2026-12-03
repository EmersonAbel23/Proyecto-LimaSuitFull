import { useEffect, useState } from 'react';
import api from '../api/axiosConfig';

export default function RoomServicePage() {
  const [reservas, setReservas] = useState([]);
  const [productos, setProductos] = useState([]);
  const [idReserva, setIdReserva] = useState('');
  const [carrito, setCarrito] = useState([]);
  const [observacion, setObservacion] = useState('');
  const [mensaje, setMensaje] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    cargarDatos();
  }, []);

  const cargarDatos = async () => {
    try {
      const [resRes, resProd] = await Promise.all([
        api.get('/recepcion/reservas'),
        api.get('/recepcion/almacen/productos')
      ]);
      const activas = resRes.data.datos.filter((r) => r.estado === 'EN_CURSO');
      setReservas(activas);
      if (activas.length > 0) setIdReserva(activas[0].idReserva);
      setProductos(resProd.data.datos || []);
    } catch (err) {
      console.error(err);
    }
  };

  const puedeCargarAlHuesped = (producto) => Number(producto.stockActual) > 0
    && Number(producto.precioVenta) > 0
    && producto.categoria?.toUpperCase() !== 'LIMPIEZA';

  const agregarProducto = (prod) => {
    if (!puedeCargarAlHuesped(prod)) return;
    setCarrito((prev) => {
      const existe = prev.find((i) => i.idProducto === prod.idProducto);
      if (existe) {
        return prev.map((i) => (i.idProducto === prod.idProducto ? { ...i, cantidad: i.cantidad + 1 } : i));
      }
      return [...prev, { idProducto: prod.idProducto, nombre: prod.nombre, precio: prod.precioVenta, cantidad: 1 }];
    });
  };

  const quitarProducto = (idProducto) => {
    setCarrito((prev) => prev.filter((i) => i.idProducto !== idProducto));
  };

  const enviarPedido = async (e) => {
    e.preventDefault();
    setError('');
    if (!idReserva) return setError('Selecciona una habitación/estadía activa.');
    if (carrito.length === 0) return setError('Agrega al menos un producto al pedido.');

    try {
      await api.post('/recepcion/room-service', {
        idReserva: Number(idReserva),
        observacion,
        items: carrito.map((c) => ({ idProducto: c.idProducto, cantidad: c.cantidad }))
      });
      setMensaje('Pedido cargado a la habitación y stock descontado automáticamente.');
      setCarrito([]);
      setObservacion('');
      cargarDatos();
    } catch (err) {
      setError(err.response?.data?.mensaje || 'Error al registrar consumo.');
    }
  };

  const total = carrito.reduce((acc, item) => acc + Number(item.precio) * item.cantidad, 0);

  return (
    <div>
      {mensaje && <div className="alert alert-success py-2">{mensaje}</div>}
      {error && <div className="alert alert-danger py-2">{error}</div>}

      <h2 className="fw-bold mb-1">Consumos y Room Service</h2>
      <p className="text-muted mb-4">Carga bebidas, snacks y servicios adicionales a la cuenta del huésped.</p>

      <div className="row g-4">
        <div className="col-lg-7">
          <div className="card-ls p-4">
            <h6 className="fw-bold text-gold mb-3">CATÁLOGO DE PRODUCTOS DISPONIBLES</h6>
            <p className="text-muted small mb-3">
              Se muestran todos los productos del catálogo. Los insumos de limpieza, sin stock o sin precio de venta no se pueden cargar a la cuenta del huésped.
            </p>
            <div className="row g-2">
              {productos.map((p) => (
                <div key={p.idProducto} className="col-md-6">
                  <div className="p-3 rounded border border-secondary border-opacity-25 d-flex justify-content-between align-items-center">
                    <div>
                      <div className="fw-semibold">{p.nombre}</div>
                      <small className="text-muted d-block">{p.categoria} · Stock: {p.stockActual}</small>
                      <small className={Number(p.precioVenta) > 0 ? 'text-gold' : 'text-warning'}>
                        S/ {Number(p.precioVenta).toFixed(2)}
                        {puedeCargarAlHuesped(p) ? '' : ` · ${p.categoria?.toUpperCase() === 'LIMPIEZA' ? 'Insumo operativo' : Number(p.stockActual) <= 0 ? 'Agotado' : 'No vendible'}`}
                      </small>
                    </div>
                    <button
                      type="button"
                      className="btn btn-sm btn-outline-gold"
                      onClick={() => agregarProducto(p)}
                      disabled={!puedeCargarAlHuesped(p)}
                      aria-label={`Agregar ${p.nombre} a la cuenta`}
                    >
                      <i className="bi bi-plus-lg" aria-hidden="true"></i>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="col-lg-5">
          <div className="card-ls p-4">
            <h6 className="fw-bold text-gold mb-3">DETALLE DEL PEDIDO</h6>
            <form onSubmit={enviarPedido}>
              <div className="mb-3">
                <label className="form-label small">Estadía / Huésped activo</label>
                <select className="form-select" value={idReserva} onChange={(e) => setIdReserva(e.target.value)} required>
                  <option value="">-- Seleccionar huésped --</option>
                  {reservas.map((r) => (
                    <option key={r.idReserva} value={r.idReserva}>
                      Reserva #{r.idReserva} - {r.cliente?.nombres} {r.cliente?.apellidos}
                    </option>
                  ))}
                </select>
              </div>

              {carrito.length === 0 ? (
                <p className="text-muted small">Selecciona productos de la izquierda.</p>
              ) : (
                <ul className="list-group list-group-flush mb-3">
                  {carrito.map((item) => (
                    <li key={item.idProducto} className="list-group-item bg-transparent text-light d-flex justify-content-between align-items-center px-0">
                      <div>
                        <span>{item.cantidad}x {item.nombre}</span>
                        <small className="d-block text-muted">S/ {(item.precio * item.cantidad).toFixed(2)}</small>
                      </div>
                      <button type="button" className="btn btn-sm btn-outline-danger" onClick={() => quitarProducto(item.idProducto)}>
                        <i className="bi bi-trash"></i>
                      </button>
                    </li>
                  ))}
                </ul>
              )}

              <div className="mb-3">
                <label className="form-label small">Observación</label>
                <input type="text" className="form-control form-control-sm" placeholder="Ej: Llevar hielo adicional"
                  value={observacion} onChange={(e) => setObservacion(e.target.value)} />
              </div>

              <div className="d-flex justify-content-between fw-bold fs-5 border-top border-secondary pt-3 mb-3">
                <span>Total consumo:</span>
                <span className="text-gold">S/ {total.toFixed(2)}</span>
              </div>

              <button type="submit" className="btn btn-gold w-100">Cargar a cuenta de habitación</button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
