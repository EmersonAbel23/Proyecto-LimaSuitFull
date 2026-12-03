import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import LogoLimaSuite from '../components/LogoLimaSuite';

export default function LoginPage() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const userData = await login(username, password);
      if (userData.rol === 'LIMPIEZA') {
        navigate('/limpieza');
      } else {
        navigate('/');
      }
    } catch (err) {
      const msg = err.response?.data?.mensaje || 'Error al conectar con el servidor.';
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-vh-100 d-flex align-items-center justify-content-center px-3" style={{
      background: 'radial-gradient(circle at 20% 20%, rgba(212,175,55,.10), transparent 28%), linear-gradient(135deg, #080808 0%, #111111 100%)'
    }}>
      <div className="container">
        <div className="row align-items-center justify-content-center g-5">
          {/* Logo Izquierda */}
          <div className="col-md-5 text-center">
            <LogoLimaSuite size={150} />
          </div>

          {/* Tarjeta Login Derecha */}
          <div className="col-md-5 col-lg-4">
            <div className="bg-white text-dark p-4 p-md-5 rounded-4 shadow-lg border border-warning border-opacity-25">
              <p className="text-uppercase text-center text-secondary small fw-bold mb-2" style={{ letterSpacing: '3px' }}>Acceso administrativo</p>
              <h2 className="brand-font fw-bold text-center mb-1 display-6">Bienvenido</h2>

              {error && (
                <div className="alert alert-danger py-2 small" role="alert">
                  <i className="bi bi-exclamation-triangle-fill me-2"></i>
                  {error}
                </div>
              )}

              <form onSubmit={handleSubmit}>
                <div className="mb-3">
                  <label className="form-label fw-semibold small text-dark">Usuario</label>
                  <input
                    type="text"
                    className="form-control bg-light text-dark border-secondary-subtle py-2"
                    style={{ backgroundColor: '#f3f4f6', color: '#111' }}
                    placeholder="Ej: Emerson o admin"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    required
                  />
                </div>

                <div className="mb-4">
                  <div className="d-flex justify-content-between">
                    <label className="form-label fw-semibold small text-dark">Contraseña</label>
                    <button
                      type="button"
                      className="btn btn-link btn-sm p-0 text-decoration-none text-dark fw-semibold"
                      onClick={() => setShowPass(!showPass)}
                    >
                      {showPass ? 'Ocultar' : 'Mostrar'}
                    </button>
                  </div>
                  <input
                    type={showPass ? 'text' : 'password'}
                    className="form-control bg-light text-dark border-secondary-subtle py-2"
                    style={{ backgroundColor: '#f3f4f6', color: '#111' }}
                    placeholder="Tu contraseña"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                  />
                </div>

                <button
                  type="submit"
                  className="btn btn-dark w-100 py-2 fw-bold text-uppercase"
                  style={{ letterSpacing: '1px' }}
                  disabled={loading}
                >
                  {loading ? 'VERIFICANDO...' : 'INICIAR SESIÓN'}
                </button>
              </form>

              <div className="text-center mt-3">
                <small style={{ color: '#59616b' }}>La cuenta se bloquea temporalmente después de 6 intentos fallidos.</small>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
