import { useEffect, useState } from 'react';
import api from '../api/axiosConfig';

const fechaLocal = () => {
  const fecha = new Date();
  fecha.setMinutes(fecha.getMinutes() - fecha.getTimezoneOffset());
  return fecha.toISOString().slice(0, 10);
};

const periodoActual = fechaLocal().slice(0, 7);

const etiquetaEstado = {
  ASISTIO: 'Asistió',
  TARDANZA: 'Tardanza',
  FALTO: 'Faltó'
};

const claseEstado = {
  ASISTIO: 'bg-success',
  TARDANZA: 'bg-warning text-dark',
  FALTO: 'bg-danger'
};

const esDiaTrabajado = (asistencia) => asistencia.estado === 'ASISTIO'
  || asistencia.estado === 'TARDANZA'
  || (!asistencia.estado && Boolean(asistencia.horaEntrada));

const formatoSoles = (monto) => `S/ ${Number(monto || 0).toFixed(2)}`;

export default function PersonalPage() {
  const [empleados, setEmpleados] = useState([]);
  const [pagos, setPagos] = useState([]);
  const [asistenciasDia, setAsistenciasDia] = useState([]);
  const [asistenciasMes, setAsistenciasMes] = useState([]);
  const [fechaAsistencia, setFechaAsistencia] = useState(fechaLocal());
  const [periodoPlanilla, setPeriodoPlanilla] = useState(periodoActual);
  const [cargandoAsistencia, setCargandoAsistencia] = useState(false);
  const [pagandoEmpleado, setPagandoEmpleado] = useState(null);
  const [mensaje, setMensaje] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    cargarDatos();
    cargarAsistenciaDia(fechaAsistencia);
    cargarAsistenciaMes(periodoPlanilla);
  }, []);

  const cargarDatos = async () => {
    setError('');
    try {
      const [respuestaEmpleados, respuestaPagos] = await Promise.all([
        api.get('/admin/empleados'),
        api.get('/admin/planilla')
      ]);
      setEmpleados(respuestaEmpleados.data.datos || []);
      setPagos(respuestaPagos.data.datos || []);
    } catch (err) {
      setError(err.response?.data?.mensaje || 'No se pudo cargar el personal y la planilla.');
    }
  };

  const cargarAsistenciaDia = async (fecha) => {
    setCargandoAsistencia(true);
    try {
      const respuesta = await api.get('/admin/asistencias', { params: { inicio: fecha, fin: fecha } });
      setAsistenciasDia(respuesta.data.datos || []);
    } catch (err) {
      setError(err.response?.data?.mensaje || 'No se pudo cargar la asistencia del día.');
    } finally {
      setCargandoAsistencia(false);
    }
  };

  const cargarAsistenciaMes = async (periodo) => {
    const [anio, mes] = periodo.split('-').map(Number);
    const ultimoDia = new Date(anio, mes, 0).getDate();
    const inicio = `${periodo}-01`;
    const fin = `${periodo}-${String(ultimoDia).padStart(2, '0')}`;
    try {
      const respuesta = await api.get('/admin/asistencias', { params: { inicio, fin } });
      setAsistenciasMes(respuesta.data.datos || []);
    } catch (err) {
      setError(err.response?.data?.mensaje || 'No se pudo cargar la asistencia del periodo.');
    }
  };

  const cambiarFechaAsistencia = (fecha) => {
    if (!fecha) return;
    setFechaAsistencia(fecha);
    setMensaje('');
    setError('');
    cargarAsistenciaDia(fecha);
  };

  const cambiarPeriodoPlanilla = (periodo) => {
    if (!periodo) return;
    setPeriodoPlanilla(periodo);
    setError('');
    cargarAsistenciaMes(periodo);
  };

  const marcarAsistencia = async (empleado, estado) => {
    setError('');
    setMensaje('');
    try {
      await api.put(`/admin/asistencias/${empleado.idEmpleado}`, {
        fecha: fechaAsistencia,
        estado
      });
      setMensaje(`${etiquetaEstado[estado]} registrado para ${empleado.nombres} ${empleado.apellidos}.`);
      await Promise.all([
        cargarAsistenciaDia(fechaAsistencia),
        cargarAsistenciaMes(periodoPlanilla)
      ]);
    } catch (err) {
      setError(err.response?.data?.mensaje || 'No se pudo guardar la asistencia.');
    }
  };

  const resumenPlanilla = (empleado) => {
    const registros = asistenciasMes.filter((asistencia) => asistencia.empleado?.idEmpleado === empleado.idEmpleado);
    const diasAsistidos = registros.filter((asistencia) => (asistencia.estado || (asistencia.horaEntrada ? 'ASISTIO' : '')) === 'ASISTIO').length;
    const tardanzas = registros.filter((asistencia) => asistencia.estado === 'TARDANZA').length;
    const faltas = registros.filter((asistencia) => asistencia.estado === 'FALTO').length;
    const diasTrabajados = diasAsistidos + tardanzas;
    const montoCalculado = Number(empleado.sueldoBase || 0) * diasTrabajados / 30;
    return { diasAsistidos, tardanzas, faltas, diasTrabajados, montoCalculado };
  };

  const pagarSueldo = async (empleado) => {
    const resumen = resumenPlanilla(empleado);
    if (resumen.diasTrabajados === 0) {
      setError('No hay días trabajados registrados para este colaborador en el periodo.');
      return;
    }
    if (!window.confirm(
      `¿Pagar ${formatoSoles(resumen.montoCalculado)} a ${empleado.nombres} por ${resumen.diasTrabajados} días trabajados en ${periodoPlanilla}?`
    )) return;

    setError('');
    setMensaje('');
    setPagandoEmpleado(empleado.idEmpleado);
    try {
      const respuesta = await api.post('/admin/planilla/pagar', {
        idEmpleado: empleado.idEmpleado,
        periodoMes: periodoPlanilla,
        bonificaciones: 0,
        descuentos: 0
      });
      setMensaje(`Planilla pagada a ${empleado.nombres}: ${formatoSoles(respuesta.data.datos.montoNeto)}.`);
      const respuestaPagos = await api.get('/admin/planilla');
      setPagos(respuestaPagos.data.datos || []);
    } catch (err) {
      setError(err.response?.data?.mensaje || 'No se pudo procesar el pago de planilla.');
    } finally {
      setPagandoEmpleado(null);
    }
  };

  const asistenciaDeEmpleado = (idEmpleado) => asistenciasDia.find(
    (asistencia) => asistencia.empleado?.idEmpleado === idEmpleado
  );

  return (
    <div>
      {mensaje && <div className="alert alert-success py-2" role="status">{mensaje}</div>}
      {error && <div className="alert alert-danger py-2" role="alert">{error}</div>}
      <h2 className="fw-bold mb-4">Personal, Asistencia y Planilla</h2>

      <section className="card-ls p-3 p-md-4 mb-4">
        <div className="d-flex flex-column flex-sm-row justify-content-between align-items-sm-center gap-3 mb-3">
          <div>
            <h5 className="fw-bold text-gold mb-1">Asistencia diaria</h5>
            <p className="text-muted small mb-0">Marca un estado por colaborador para la fecha seleccionada.</p>
          </div>
          <div>
            <label htmlFor="fecha-asistencia" className="form-label small mb-1">Fecha</label>
            <input id="fecha-asistencia" type="date" className="form-control" max={fechaLocal()} value={fechaAsistencia}
              onChange={(e) => cambiarFechaAsistencia(e.target.value)} />
          </div>
        </div>

        <div className="table-responsive">
          <table className="table table-dark table-hover align-middle mb-0">
            <thead>
              <tr className="text-muted small">
                <th>Colaborador</th>
                <th>Cargo</th>
                <th>Estado del día</th>
                <th>Marcar asistencia</th>
              </tr>
            </thead>
            <tbody>
              {empleados.length === 0 ? (
                <tr><td colSpan="4" className="text-center text-muted py-3">No hay colaboradores registrados.</td></tr>
              ) : empleados.map((empleado) => {
                const asistencia = asistenciaDeEmpleado(empleado.idEmpleado);
                const estadoActual = asistencia?.estado || (asistencia?.horaEntrada ? 'ASISTIO' : null);
                return (
                  <tr key={empleado.idEmpleado}>
                    <td className="fw-semibold">{empleado.nombres} {empleado.apellidos}</td>
                    <td>{empleado.cargo}</td>
                    <td>
                      {estadoActual
                        ? <span className={`badge ${claseEstado[estadoActual]}`}>{etiquetaEstado[estadoActual]}</span>
                        : <span className="badge bg-secondary">Sin marcar</span>}
                    </td>
                    <td>
                      <div className="d-flex flex-wrap gap-1">
                        {[
                          ['ASISTIO', 'Asistió', 'success'],
                          ['TARDANZA', 'Tardanza', 'warning'],
                          ['FALTO', 'Faltó', 'danger']
                        ].map(([estado, etiqueta, color]) => (
                          <button
                            key={estado}
                            type="button"
                            className={`btn btn-sm ${estadoActual === estado ? `btn-${color}` : `btn-outline-${color}`}`}
                            onClick={() => marcarAsistencia(empleado, estado)}
                            disabled={cargandoAsistencia}
                          >
                            {etiqueta}
                          </button>
                        ))}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      <section className="card-ls p-3 p-md-4 mb-4">
        <div className="d-flex flex-column flex-sm-row justify-content-between align-items-sm-center gap-3 mb-3">
          <div>
            <h5 className="fw-bold text-gold mb-1">Cálculo de planilla</h5>
            <p className="text-muted small mb-0">
              Regla estimada: sueldo mensual ÷ 30 × días asistidos o tardanzas. Las faltas no cuentan como días trabajados.
            </p>
          </div>
          <div>
            <label htmlFor="periodo-planilla" className="form-label small mb-1">Periodo</label>
            <input id="periodo-planilla" type="month" className="form-control" max={periodoActual} value={periodoPlanilla}
              onChange={(e) => cambiarPeriodoPlanilla(e.target.value)} />
          </div>
        </div>

        <div className="table-responsive">
          <table className="table table-dark table-hover align-middle mb-0">
            <thead>
              <tr className="text-muted small">
                <th>Colaborador</th>
                <th>Sueldo base mensual</th>
                <th>Asistió</th>
                <th>Tardanzas</th>
                <th>Faltó</th>
                <th>Días trabajados</th>
                <th className="text-end">Pago estimado</th>
                <th>Acción</th>
              </tr>
            </thead>
            <tbody>
              {empleados.map((empleado) => {
                const resumen = resumenPlanilla(empleado);
                const pagoExistente = pagos.some((pago) =>
                  pago.empleado?.idEmpleado === empleado.idEmpleado && pago.periodoMes === periodoPlanilla
                );
                return (
                  <tr key={empleado.idEmpleado}>
                    <td className="fw-semibold">{empleado.nombres} {empleado.apellidos}</td>
                    <td>{formatoSoles(empleado.sueldoBase)}</td>
                    <td>{resumen.diasAsistidos}</td>
                    <td>{resumen.tardanzas}</td>
                    <td>{resumen.faltas}</td>
                    <td>{resumen.diasTrabajados}</td>
                    <td className="text-end fw-bold text-gold">{formatoSoles(resumen.montoCalculado)}</td>
                    <td>
                      <button type="button" className="btn btn-sm btn-gold"
                        onClick={() => pagarSueldo(empleado)}
                        disabled={pagoExistente || resumen.diasTrabajados === 0 || pagandoEmpleado === empleado.idEmpleado}>
                        {pagoExistente ? 'Pagado' : pagandoEmpleado === empleado.idEmpleado ? 'Procesando...' : 'Pagar planilla'}
                      </button>
                    </td>
                  </tr>
                );
              })}
              {empleados.length === 0 && (
                <tr><td colSpan="8" className="text-center text-muted py-3">No hay colaboradores registrados.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      <section className="card-ls p-3 p-md-4">
        <h5 className="fw-bold text-gold mb-3">Historial de pagos de planilla</h5>
        <div className="table-responsive">
          <table className="table table-dark table-sm align-middle mb-0">
            <thead>
              <tr className="text-muted small">
                <th>Periodo</th><th>Colaborador</th><th>Días trabajados</th><th>Faltas</th><th>Sueldo base</th><th>Pago realizado</th><th>Fecha de pago</th>
              </tr>
            </thead>
            <tbody>
              {pagos.map((pago) => (
                <tr key={pago.idPagoTrabajador}>
                  <td>{pago.periodoMes}</td>
                  <td>{pago.empleado?.nombres} {pago.empleado?.apellidos}</td>
                  <td>{pago.diasTrabajados ?? '—'}</td>
                  <td>{pago.diasFaltados ?? '—'}</td>
                  <td>{formatoSoles(pago.sueldoBase)}</td>
                  <td className="text-success fw-bold">
                    {formatoSoles(pago.montoNeto ?? Number(pago.sueldoBase || 0) + Number(pago.bonificaciones || 0) - Number(pago.descuentos || 0))}
                  </td>
                  <td>{pago.fechaPago}</td>
                </tr>
              ))}
              {pagos.length === 0 && (
                <tr><td colSpan="7" className="text-center text-muted py-3">Aún no hay pagos de planilla registrados.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
