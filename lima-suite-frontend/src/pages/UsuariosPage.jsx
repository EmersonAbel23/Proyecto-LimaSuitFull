import { useEffect, useMemo, useState } from 'react';
import api from '../api/axiosConfig';
import { useAuth } from '../context/AuthContext';

const ROLES = [
  { value: 'ADMINISTRADOR', label: 'Administrador', description: 'Acceso completo a la administración.' },
  { value: 'RECEPCION', label: 'Recepción', description: 'Reservas, huéspedes, caja y consumos.' },
  { value: 'LIMPIEZA', label: 'Limpieza', description: 'Tareas y estado de habitaciones.' }
];

const FORMULARIO_INICIAL = { username: '', password: '', rol: 'RECEPCION', idEmpleado: '' };
const rolLabel = (rol) => ROLES.find((opcion) => opcion.value === rol)?.label || rol;

const estaBloqueado = (usuario) => usuario.bloqueadoHasta
  && new Date(usuario.bloqueadoHasta).getTime() > Date.now();

const formatoFecha = (valor) => {
  if (!valor) return '';
  const fecha = new Date(valor);
  return Number.isNaN(fecha.getTime())
    ? String(valor)
    : fecha.toLocaleString('es-PE', { dateStyle: 'short', timeStyle: 'short' });
};

export default function UsuariosPage() {
  const { user: usuarioActual } = useAuth();
  const [usuarios, setUsuarios] = useState([]);
  const [empleados, setEmpleados] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState('');
  const [mensaje, setMensaje] = useState('');
  const [busqueda, setBusqueda] = useState('');
  const [filtroRol, setFiltroRol] = useState('');
  const [filtroEstado, setFiltroEstado] = useState('');
  const [modalUsuario, setModalUsuario] = useState(false);
  const [usuarioEditando, setUsuarioEditando] = useState(null);
  const [form, setForm] = useState(FORMULARIO_INICIAL);
  const [mostrarPassword, setMostrarPassword] = useState(false);
  const [usuarioPassword, setUsuarioPassword] = useState(null);
  const [formPassword, setFormPassword] = useState({ password: '', confirmacion: '' });
  const [mostrarPasswordReset, setMostrarPasswordReset] = useState(false);

  useEffect(() => {
    cargar();
  }, []);

  const cargar = async () => {
    setCargando(true);
    setError('');
    try {
      const [respuestaUsuarios, respuestaEmpleados] = await Promise.all([
        api.get('/admin/usuarios'),
        api.get('/admin/empleados')
      ]);
      setUsuarios(respuestaUsuarios.data.datos || []);
      setEmpleados(respuestaEmpleados.data.datos || []);
    } catch (err) {
      setError(err.response?.data?.mensaje || 'No se pudieron cargar las cuentas de usuario.');
    } finally {
      setCargando(false);
    }
  };

  const usuarioEsPropio = (usuario) => usuario.username?.toLowerCase() === usuarioActual?.username?.toLowerCase();

  const empleadosDisponibles = useMemo(() => empleados.filter((empleado) => (
    !usuarios.some((usuario) => usuario.idEmpleado === empleado.idEmpleado
      && usuario.idUsuario !== usuarioEditando?.idUsuario)
  )), [empleados, usuarios, usuarioEditando]);

  const usuariosFiltrados = useMemo(() => {
    const termino = busqueda.trim().toLowerCase();
    return usuarios.filter((usuario) => {
      const coincideTexto = !termino
        || [usuario.username, usuario.empleadoNombre, usuario.empleadoCargo, rolLabel(usuario.rol)]
          .some((valor) => String(valor || '').toLowerCase().includes(termino));
      const coincideRol = !filtroRol || usuario.rol === filtroRol;
      const bloqueado = estaBloqueado(usuario);
      const coincideEstado = !filtroEstado
        || (filtroEstado === 'BLOQUEADO' ? bloqueado : usuario.estado === filtroEstado);
      return coincideTexto && coincideRol && coincideEstado;
    });
  }, [usuarios, busqueda, filtroRol, filtroEstado]);

  const abrirCrear = () => {
    setUsuarioEditando(null);
    setForm(FORMULARIO_INICIAL);
    setMostrarPassword(false);
    setError('');
    setMensaje('');
    setModalUsuario(true);
  };

  const abrirEditar = (usuario) => {
    setUsuarioEditando(usuario);
    setForm({
      username: usuario.username || '',
      password: '',
      rol: usuario.rol || 'RECEPCION',
      idEmpleado: usuario.idEmpleado ? String(usuario.idEmpleado) : ''
    });
    setError('');
    setMensaje('');
    setModalUsuario(true);
  };

  const guardarUsuario = async (e) => {
    e.preventDefault();
    setError('');
    setMensaje('');
    if (!form.idEmpleado) {
      setError('Selecciona el colaborador que usará esta cuenta.');
      return;
    }

    setGuardando(true);
    try {
      const datos = {
        username: form.username.trim(),
        rol: form.rol,
        idEmpleado: Number(form.idEmpleado)
      };
      if (usuarioEditando) {
        await api.put(`/admin/usuarios/${usuarioEditando.idUsuario}`, datos);
        setMensaje('Cuenta de usuario actualizada correctamente.');
      } else {
        await api.post('/admin/usuarios', { ...datos, password: form.password });
        setMensaje('Cuenta creada y vinculada al colaborador.');
      }
      setModalUsuario(false);
      await cargar();
    } catch (err) {
      setError(err.response?.data?.mensaje || 'No se pudo guardar la cuenta.');
    } finally {
      setGuardando(false);
    }
  };

  const cambiarEstado = async (usuario) => {
    const nuevoEstado = usuario.estado === 'ACTIVO' ? 'INACTIVO' : 'ACTIVO';
    const accion = nuevoEstado === 'INACTIVO' ? 'desactivar' : 'activar';
    if (!window.confirm(`¿Deseas ${accion} el acceso de "${usuario.username}"?`)) return;

    setError('');
    setMensaje('');
    setGuardando(true);
    try {
      await api.patch(`/admin/usuarios/${usuario.idUsuario}/estado`, { estado: nuevoEstado });
      setMensaje(nuevoEstado === 'ACTIVO'
        ? `Acceso de ${usuario.username} activado.`
        : `Acceso de ${usuario.username} desactivado.`);
      await cargar();
    } catch (err) {
      setError(err.response?.data?.mensaje || `No se pudo ${accion} la cuenta.`);
    } finally {
      setGuardando(false);
    }
  };

  const desbloquear = async (usuario) => {
    setError('');
    setMensaje('');
    setGuardando(true);
    try {
      await api.patch(`/admin/usuarios/${usuario.idUsuario}/desbloquear`);
      setMensaje(`Se reiniciaron los intentos fallidos de ${usuario.username}.`);
      await cargar();
    } catch (err) {
      setError(err.response?.data?.mensaje || 'No se pudo retirar el bloqueo.');
    } finally {
      setGuardando(false);
    }
  };

  const abrirRestablecerPassword = (usuario) => {
    setUsuarioPassword(usuario);
    setFormPassword({ password: '', confirmacion: '' });
    setMostrarPasswordReset(false);
    setError('');
    setMensaje('');
  };

  const restablecerPassword = async (e) => {
    e.preventDefault();
    setError('');
    setMensaje('');
    if (formPassword.password !== formPassword.confirmacion) {
      setError('Las contraseñas no coinciden.');
      return;
    }

    setGuardando(true);
    try {
      await api.patch(`/admin/usuarios/${usuarioPassword.idUsuario}/password`, {
        password: formPassword.password
      });
      setMensaje(`Contraseña restablecida para ${usuarioPassword.username}. Se retiró cualquier bloqueo por intentos fallidos.`);
      setUsuarioPassword(null);
      await cargar();
    } catch (err) {
      setError(err.response?.data?.mensaje || 'No se pudo restablecer la contraseña.');
    } finally {
      setGuardando(false);
    }
  };

  const activos = usuarios.filter((usuario) => usuario.estado === 'ACTIVO' && !estaBloqueado(usuario)).length;
  const bloqueados = usuarios.filter(estaBloqueado).length;
  const inactivos = usuarios.filter((usuario) => usuario.estado !== 'ACTIVO').length;

  return (
    <div>
      {mensaje && <div className="alert alert-success py-2" role="status">{mensaje}</div>}
      {error && !modalUsuario && !usuarioPassword && <div className="alert alert-danger py-2" role="alert">{error}</div>}

      <div className="d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-3 mb-4">
        <div>
          <h2 className="fw-bold mb-1">Usuarios y accesos</h2>
          <p className="text-muted mb-0">Crea cuentas para el personal, asigna roles y controla el acceso al sistema.</p>
        </div>
        <div className="d-flex gap-2">
          <button type="button" className="btn btn-outline-gold" onClick={cargar} disabled={cargando || guardando}>
            <i className="bi bi-arrow-clockwise me-1" aria-hidden="true"></i> Actualizar
          </button>
          <button type="button" className="btn btn-gold" onClick={abrirCrear}>
            <i className="bi bi-person-plus-fill me-1" aria-hidden="true"></i> Nuevo usuario
          </button>
        </div>
      </div>

      <div className="row g-3 mb-4">
        {[
          ['Cuentas registradas', usuarios.length, 'bi-people-fill', 'text-gold'],
          ['Accesos activos', activos, 'bi-person-check-fill', 'text-success'],
          ['Cuentas bloqueadas', bloqueados, 'bi-shield-exclamation', 'text-warning'],
          ['Cuentas inactivas', inactivos, 'bi-person-x-fill', 'text-danger']
        ].map(([label, total, icono, color]) => (
          <div className="col-6 col-xl-3" key={label}>
            <div className="card-ls p-3 h-100">
              <div className="d-flex align-items-center gap-3">
                <i className={`bi ${icono} ${color} fs-3`} aria-hidden="true"></i>
                <div>
                  <small className="text-muted">{label}</small>
                  <div className="fs-4 fw-bold">{total}</div>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      <section className="card-ls p-3 p-md-4">
        <div className="d-flex flex-column flex-lg-row justify-content-between gap-3 mb-3">
          <div>
            <h5 className="fw-bold text-gold mb-1">Cuentas del personal</h5>
            <p className="text-muted small mb-0">Las cuentas se vinculan a un colaborador y su rol define los módulos disponibles.</p>
          </div>
          <div className="row g-2">
            <div className="col-sm">
              <label className="visually-hidden" htmlFor="buscar-usuario">Buscar usuario</label>
              <div className="input-group">
                <span className="input-group-text"><i className="bi bi-search" aria-hidden="true"></i></span>
                <input id="buscar-usuario" type="search" className="form-control" placeholder="Usuario o colaborador"
                  value={busqueda} onChange={(e) => setBusqueda(e.target.value)} />
              </div>
            </div>
            <div className="col-sm-auto">
              <label className="visually-hidden" htmlFor="filtrar-rol">Filtrar por rol</label>
              <select id="filtrar-rol" className="form-select" value={filtroRol} onChange={(e) => setFiltroRol(e.target.value)}>
                <option value="">Todos los roles</option>
                {ROLES.map((rol) => <option key={rol.value} value={rol.value}>{rol.label}</option>)}
              </select>
            </div>
            <div className="col-sm-auto">
              <label className="visually-hidden" htmlFor="filtrar-estado">Filtrar por estado</label>
              <select id="filtrar-estado" className="form-select" value={filtroEstado} onChange={(e) => setFiltroEstado(e.target.value)}>
                <option value="">Todos los estados</option>
                <option value="ACTIVO">Activo</option>
                <option value="INACTIVO">Inactivo</option>
                <option value="BLOQUEADO">Bloqueado</option>
              </select>
            </div>
          </div>
        </div>

        <div className="table-responsive">
          <table className="table table-dark table-hover align-middle mb-0">
            <thead>
              <tr className="text-muted small">
                <th>Cuenta</th>
                <th>Colaborador</th>
                <th>Rol y permisos</th>
                <th>Estado</th>
                <th>Seguridad de acceso</th>
                <th className="text-end">Acciones</th>
              </tr>
            </thead>
            <tbody>
              {cargando ? (
                <tr><td colSpan="6" className="text-center text-muted py-4">Cargando usuarios...</td></tr>
              ) : usuariosFiltrados.length === 0 ? (
                <tr><td colSpan="6" className="text-center text-muted py-4">
                  {usuarios.length === 0 ? 'Todavía no hay cuentas de usuario.' : 'No hay cuentas que coincidan con los filtros.'}
                </td></tr>
              ) : usuariosFiltrados.map((usuario) => {
                const bloqueado = estaBloqueado(usuario);
                const esPropio = usuarioEsPropio(usuario);
                return (
                  <tr key={usuario.idUsuario}>
                    <td>
                      <div className="fw-semibold">{usuario.username}</div>
                      <small className="text-muted">ID #{usuario.idUsuario}</small>
                    </td>
                    <td>
                      {usuario.empleadoNombre
                        ? <><div>{usuario.empleadoNombre}</div><small className="text-muted">{usuario.empleadoCargo}</small></>
                        : <span className="text-warning small">Sin colaborador vinculado</span>}
                    </td>
                    <td>
                      <span className="badge bg-warning text-dark">{rolLabel(usuario.rol)}</span>
                    </td>
                    <td>
                      <span className={`badge ${usuario.estado === 'ACTIVO' ? 'bg-success' : 'bg-secondary'}`}>
                        {usuario.estado === 'ACTIVO' ? 'Activo' : 'Inactivo'}
                      </span>
                    </td>
                    <td>
                      {bloqueado ? (
                        <div>
                          <span className="badge bg-danger">Bloqueado</span>
                          <small className="d-block text-muted mt-1">Hasta {formatoFecha(usuario.bloqueadoHasta)}</small>
                        </div>
                      ) : (
                        <span className="small text-muted">
                          {usuario.intentosFallidos || 0} intento(s) fallido(s)
                        </span>
                      )}
                    </td>
                    <td className="text-end">
                      <div className="d-flex justify-content-end flex-wrap gap-1">
                        <button type="button" className="btn btn-sm btn-outline-gold" title="Editar cuenta" disabled={esPropio}
                          aria-label={`Editar cuenta de ${usuario.username}`} onClick={() => abrirEditar(usuario)}>
                          <i className="bi bi-pencil-square" aria-hidden="true"></i>
                        </button>
                        <button type="button" className="btn btn-sm btn-outline-info" title="Restablecer contraseña"
                          aria-label={`Restablecer contraseña de ${usuario.username}`} onClick={() => abrirRestablecerPassword(usuario)}>
                          <i className="bi bi-key" aria-hidden="true"></i>
                        </button>
                        {(bloqueado || usuario.intentosFallidos > 0) && (
                          <button type="button" className="btn btn-sm btn-outline-success" title="Retirar bloqueo"
                            aria-label={`Retirar bloqueo de ${usuario.username}`} disabled={guardando}
                            onClick={() => desbloquear(usuario)}>
                            <i className="bi bi-unlock" aria-hidden="true"></i>
                          </button>
                        )}
                        <button type="button" className={`btn btn-sm ${usuario.estado === 'ACTIVO' ? 'btn-outline-danger' : 'btn-outline-success'}`}
                          title={usuario.estado === 'ACTIVO' ? 'Desactivar acceso' : 'Activar acceso'}
                          aria-label={`${usuario.estado === 'ACTIVO' ? 'Desactivar' : 'Activar'} ${usuario.username}`}
                          disabled={guardando || esPropio}
                          onClick={() => cambiarEstado(usuario)}>
                          <i className={`bi ${usuario.estado === 'ACTIVO' ? 'bi-person-x' : 'bi-person-check'}`} aria-hidden="true"></i>
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {modalUsuario && (
        <div className="modal d-block" style={{ backgroundColor: 'rgba(0,0,0,0.8)' }} role="dialog" aria-modal="true" aria-labelledby="modal-usuario-title">
          <div className="modal-dialog modal-dialog-centered modal-dialog-scrollable">
            <div className="modal-content card-ls">
              <div className="modal-header border-secondary">
                <div>
                  <h5 id="modal-usuario-title" className="modal-title fw-bold">
                    {usuarioEditando ? 'Editar cuenta de usuario' : 'Crear acceso para colaborador'}
                  </h5>
                  <small className="text-muted">Los cambios de acceso se aplican de inmediato.</small>
                </div>
                <button type="button" className="btn-close btn-close-white" aria-label="Cerrar"
                  onClick={() => setModalUsuario(false)}></button>
              </div>
              <form onSubmit={guardarUsuario} className="d-flex flex-column flex-grow-1 overflow-hidden" style={{ minHeight: 0 }}>
                {error && <div className="alert alert-danger mx-3 mt-3 mb-0 py-2" role="alert">{error}</div>}
                <div className="modal-body flex-grow-1 overflow-y-auto" style={{ minHeight: 0 }}>
                  <div className="mb-3">
                    <label className="form-label" htmlFor="usuario-login">Nombre de usuario</label>
                    <input id="usuario-login" type="text" className="form-control" required minLength="3" maxLength="50"
                      autoComplete="username" value={form.username}
                      onChange={(e) => setForm((actual) => ({ ...actual, username: e.target.value }))} />
                    <small className="text-muted">Entre 3 y 50 caracteres.</small>
                  </div>

                  {!usuarioEditando && (
                    <div className="mb-3">
                      <label className="form-label" htmlFor="usuario-password">Contraseña inicial</label>
                      <div className="input-group">
                        <input id="usuario-password" type={mostrarPassword ? 'text' : 'password'} className="form-control"
                          required minLength="8" maxLength="100" autoComplete="new-password" value={form.password}
                          onChange={(e) => setForm((actual) => ({ ...actual, password: e.target.value }))} />
                        <button type="button" className="btn btn-outline-secondary" aria-label={mostrarPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                          onClick={() => setMostrarPassword((visible) => !visible)}>
                          <i className={`bi ${mostrarPassword ? 'bi-eye-slash' : 'bi-eye'}`} aria-hidden="true"></i>
                        </button>
                      </div>
                      <small className="text-muted">Debe tener al menos 8 caracteres.</small>
                    </div>
                  )}

                  <div className="mb-3">
                    <label className="form-label" htmlFor="usuario-rol">Rol del sistema</label>
                    <select id="usuario-rol" className="form-select" required value={form.rol}
                      onChange={(e) => setForm((actual) => ({ ...actual, rol: e.target.value }))}>
                      {ROLES.map((rol) => <option key={rol.value} value={rol.value}>{rol.label}</option>)}
                    </select>
                    <small className="text-muted">{ROLES.find((rol) => rol.value === form.rol)?.description}</small>
                  </div>

                  <div className="mb-2">
                    <label className="form-label" htmlFor="usuario-empleado">Colaborador vinculado</label>
                    <select id="usuario-empleado" className="form-select" required value={form.idEmpleado}
                      onChange={(e) => setForm((actual) => ({ ...actual, idEmpleado: e.target.value }))}>
                      <option value="">Selecciona un colaborador</option>
                      {empleadosDisponibles.map((empleado) => (
                        <option key={empleado.idEmpleado} value={empleado.idEmpleado}>
                          {empleado.nombres} {empleado.apellidos} · {empleado.cargo}
                        </option>
                      ))}
                    </select>
                    {empleadosDisponibles.length === 0 && (
                      <small className="text-warning d-block mt-2">
                        No hay colaboradores disponibles. Registra primero al personal en “Personal y planilla”.
                      </small>
                    )}
                    <small className="text-muted d-block mt-1">
                      El colaborador debe existir previamente y no tener otra cuenta vinculada.
                    </small>
                  </div>
                </div>
                <div className="modal-footer border-secondary flex-shrink-0">
                  <button type="button" className="btn btn-secondary" onClick={() => setModalUsuario(false)}>Cancelar</button>
                  <button type="submit" className="btn btn-gold" disabled={guardando || empleadosDisponibles.length === 0}>
                    {guardando ? 'Guardando...' : usuarioEditando ? 'Guardar cambios' : 'Crear usuario'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {usuarioPassword && (
        <div className="modal d-block" style={{ backgroundColor: 'rgba(0,0,0,0.8)' }} role="dialog" aria-modal="true" aria-labelledby="modal-password-title">
          <div className="modal-dialog modal-dialog-centered">
            <div className="modal-content card-ls">
              <div className="modal-header border-secondary">
                <div>
                  <h5 id="modal-password-title" className="modal-title fw-bold">Restablecer contraseña</h5>
                  <small className="text-muted">Cuenta: {usuarioPassword.username}</small>
                </div>
                <button type="button" className="btn-close btn-close-white" aria-label="Cerrar"
                  onClick={() => setUsuarioPassword(null)}></button>
              </div>
              <form onSubmit={restablecerPassword}>
                {error && <div className="alert alert-danger mx-3 mt-3 mb-0 py-2" role="alert">{error}</div>}
                <div className="modal-body">
                  <div className="mb-3">
                    <label className="form-label" htmlFor="nueva-password">Nueva contraseña</label>
                    <div className="input-group">
                      <input id="nueva-password" type={mostrarPasswordReset ? 'text' : 'password'} className="form-control"
                        required minLength="8" maxLength="100" autoComplete="new-password"
                        value={formPassword.password}
                        onChange={(e) => setFormPassword((actual) => ({ ...actual, password: e.target.value }))} />
                      <button type="button" className="btn btn-outline-secondary"
                        aria-label={mostrarPasswordReset ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                        onClick={() => setMostrarPasswordReset((visible) => !visible)}>
                        <i className={`bi ${mostrarPasswordReset ? 'bi-eye-slash' : 'bi-eye'}`} aria-hidden="true"></i>
                      </button>
                    </div>
                  </div>
                  <div>
                    <label className="form-label" htmlFor="confirmar-password">Confirmar contraseña</label>
                    <input id="confirmar-password" type={mostrarPasswordReset ? 'text' : 'password'} className="form-control"
                      required minLength="8" maxLength="100" autoComplete="new-password"
                      value={formPassword.confirmacion}
                      onChange={(e) => setFormPassword((actual) => ({ ...actual, confirmacion: e.target.value }))} />
                  </div>
                  <small className="text-muted d-block mt-2">
                    Restablecer la contraseña también reinicia los intentos fallidos y el bloqueo temporal.
                  </small>
                </div>
                <div className="modal-footer border-secondary">
                  <button type="button" className="btn btn-secondary" onClick={() => setUsuarioPassword(null)}>Cancelar</button>
                  <button type="submit" className="btn btn-gold" disabled={guardando}>
                    {guardando ? 'Guardando...' : 'Guardar contraseña'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
