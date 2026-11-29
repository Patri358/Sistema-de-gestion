import { formatARS, formatFechaCorta, formatHora } from '../utils.js';
import { IconClock } from './Icons.jsx';

function duracionTurno(turno) {
  if (turno.abierta) return 'En curso';
  if (!turno.fechaApertura || !turno.fechaCierre) return '—';
  const milisegundos = new Date(turno.fechaCierre).getTime() - new Date(turno.fechaApertura).getTime();
  if (!Number.isFinite(milisegundos) || milisegundos < 0) return '—';
  const minutos = Math.floor(milisegundos / 60000);
  const horas = Math.floor(minutos / 60);
  return `${String(horas).padStart(2, '0')}:${String(minutos % 60).padStart(2, '0')}`;
}

function tonoDiferencia(valor) {
  if (valor === null || valor === undefined) return '';
  if (Number(valor) > 0) return ' turno-diferencia-positiva';
  if (Number(valor) < 0) return ' turno-diferencia-negativa';
  return '';
}

export default function Turnos({ turnos = [], totales = {}, cargando = false }) {
  const lista = Array.isArray(turnos) ? turnos : [];
  const cantidad = totales?.cantidad ?? lista.length;

  return (
    <section className="turnos-page">
      <header className="turnos-header">
        <div>
          <h1>Turnos</h1>
          <p>Historial de aperturas y cierres de caja.</p>
        </div>
        <div className="turnos-total">
          <IconClock size={22} />
          <div>
            <strong>{cantidad}</strong>
            <span>Total de turnos</span>
          </div>
        </div>
      </header>

      {cargando ? (
        <div className="turnos-estado">Cargando turnos...</div>
      ) : lista.length === 0 ? (
        <div className="turnos-estado">No hay turnos registrados</div>
      ) : (
        <div className="turnos-tabla-wrap">
          <table className="turnos-tabla">
            <thead>
              <tr>
                <th>Apertura</th>
                <th>Cierre</th>
                <th>Duración</th>
                <th>Empleado</th>
                <th>Dinero inicial</th>
                <th>Dinero final</th>
                <th>Ventas</th>
                <th>Diferencia</th>
              </tr>
            </thead>
            <tbody>
              {lista.map((turno) => (
                <tr key={turno.id}>
                  <td>
                    <span>{formatHora(turno.fechaApertura)}</span>
                    <small>{formatFechaCorta(turno.dia)}</small>
                  </td>
                  <td>{turno.abierta ? '—' : formatHora(turno.fechaCierre)}</td>
                  <td>
                    <span className={turno.abierta ? 'turno-en-curso' : undefined}>
                      {duracionTurno(turno)}
                    </span>
                  </td>
                  <td>{turno.abiertoPor || 'Sin registro'}</td>
                  <td>{formatARS(turno.montoApertura)}</td>
                  <td>{turno.abierta ? '—' : formatARS(turno.montoCierre)}</td>
                  <td>{formatARS(turno.ventas)}</td>
                  <td className={tonoDiferencia(turno.diferencia)}>
                    {turno.abierta || turno.diferencia === null
                      ? '—'
                      : formatARS(turno.diferencia)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
