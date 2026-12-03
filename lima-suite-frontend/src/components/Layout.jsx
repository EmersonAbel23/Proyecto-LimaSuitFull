import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import LogoLimaSuite from './LogoLimaSuite';

export default function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const rol = user?.rol || '';

  const menuItems = [
    { to: '/', icon: 'bi-grid-1x2-fill', label: 'Inicio', roles: ['ADMINISTRADOR', 'RECEPCION'] },
    { to: '/recepcion', icon: 'bi-door-open-fill', label: 'Recepción', roles: ['ADMINISTRADOR', 'RECEPCION'] },
    { to: '/reservas', icon: 'bi-calendar-check-fill', label: 'Reservas', roles: ['ADMINISTRADOR', 'RECEPCION'] },
    { to: '/room-service', icon: 'bi-cup-straw', label: 'Consumos y ventas', roles: ['ADMINISTRADOR', 'RECEPCION'] },
    { to: '/caja', icon: 'bi-cash-stack', label: 'Caja', roles: ['ADMINISTRADOR', 'RECEPCION'] },
    { to: '/habitaciones', icon: 'bi-building-gear', label: 'Habitaciones', roles: ['ADMINISTRADOR', 'RECEPCION'] },
    { to: '/limpieza', icon: 'bi-stars', label: 'Limpieza', roles: ['ADMINISTRADOR', 'RECEPCION', 'LIMPIEZA'] },
    { to: '/almacen', icon: 'bi-box-seam-fill', label: 'Productos', roles: ['ADMINISTRADOR', 'RECEPCION'] },
    { to: '/clientes', icon: 'bi-people-fill', label: 'Huéspedes', roles: ['ADMINISTRADOR', 'RECEPCION'] },
    { to: '/personal', icon: 'bi-person-badge-fill', label: 'Personal y planilla', roles: ['ADMINISTRADOR'] },
    { to: '/usuarios', icon: 'bi-shield-lock-fill', label: 'Usuarios', roles: ['ADMINISTRADOR'] }
  ];

  return (
    <div>
      {/* Sidebar */}
      <aside className="sidebar-container py-3">
        <div className="mb-3 px-3">
          <LogoLimaSuite size={72} />
        </div>

        <nav className="flex-grow-1">
          {menuItems
            .filter((item) => item.roles.includes(rol))
            .map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                className={({ isActive }) => `nav-item-ls ${isActive ? 'active' : ''}`}
              >
                <i className={`bi ${item.icon}`}></i>
                <span>{item.label}</span>
              </NavLink>
            ))}
        </nav>

        <div className="px-3 pt-2 border-top border-secondary border-opacity-25 text-center">
          <small className="text-muted d-block">{user?.nombreCompleto}</small>
          <span className="badge bg-dark border border-warning text-gold mt-1">Rol: {rol}</span>
        </div>
      </aside>

      {/* Main Content */}
      <main className="main-content">
        <div className="d-flex justify-content-end align-items-center gap-3 mb-3">
          <span className="badge rounded-pill px-3 py-2" style={{ backgroundColor: '#1d1d20', border: '1px solid #333' }}>
            <i className="bi bi-person-circle text-gold me-2"></i>
            Rol: {rol}
          </span>
          <button onClick={handleLogout} className="btn btn-sm btn-outline-secondary text-light">
            <i className="bi bi-box-arrow-right me-1"></i> Cerrar sesión
          </button>
        </div>

        <Outlet />
      </main>
    </div>
  );
}
