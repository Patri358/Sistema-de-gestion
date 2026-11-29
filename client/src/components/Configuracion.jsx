import { useEffect, useState } from 'react';
import {
  IconAlert,
  IconCalendar,
  IconDownload,
  IconMoon,
  IconPalette,
  IconSettings,
  IconSun,
} from './Icons.jsx';

const SECCIONES = [
  {
    id: 'apariencia',
    etiqueta: 'Apariencia',
    detalle: 'modo oscuro',
    Icono: IconPalette,
  },
  {
    id: 'calendario',
    etiqueta: 'Calendario de vencimientos',
    detalle: 'avisos y stock cero',
    Icono: IconCalendar,
  },
  {
    id: 'base',
    etiqueta: 'Base de datos',
    detalle: 'descargar copia',
    Icono: IconDownload,
    admin: true,
  },
];

export default function Configuracion({
  modoOscuro,
  onCambiarModo,
  esAdmin,
  onDescargarBase,
  configVencimientos,
  onGuardarConfigVencimientos,
}) {
  const avisosConfigurados = configVencimientos?.avisos?.length
    ? configVencimientos.avisos
    : ['dia'];

  const [seccionActiva, setSeccionActiva] = useState('apariencia');
  const [avisos, setAvisos] = useState(avisosConfigurados);
  const [borrarStockCero, setBorrarStockCero] = useState(
    configVencimientos?.borrarStockCero ?? false
  );
  const [errorConfig, setErrorConfig] = useState('');
  const [guardandoConfig, setGuardandoConfig] = useState(false);

  useEffect(() => {
    setAvisos(avisosConfigurados);
    setBorrarStockCero(configVencimientos?.borrarStockCero ?? false);
  }, [avisosConfigurados.join(','), configVencimientos?.borrarStockCero]);

  function alternarAviso(valor) {
    setAvisos((actual) =>
      actual.includes(valor) ? actual.filter((item) => item !== valor) : [...actual, valor]
    );
  }

  async function guardarConfiguracion() {
    setErrorConfig('');
    setGuardandoConfig(true);
    try {
      await onGuardarConfigVencimientos({ avisos, borrarStockCero });
    } catch (err) {
      setErrorConfig(err.message);
    } finally {
      setGuardandoConfig(false);
    }
  }

  const seccionesVisibles = SECCIONES.filter((seccion) => !seccion.admin || esAdmin);

  return (
    <section className="configuracion-page">
      <header className="configuracion-header">
        <div>
          <h1>Configuración</h1>
          <p>Apariencia, calendario y datos del sistema</p>
        </div>
        <IconSettings size={22} />
      </header>

      <div className="config-layout">
        <nav className="config-nav" aria-label="Secciones de configuración">
          {seccionesVisibles.map((seccion) => {
            const Icono = seccion.Icono;
            return (
              <button
                key={seccion.id}
                type="button"
                className={`config-nav-item ${seccionActiva === seccion.id ? 'activa' : ''}`}
                aria-label={seccion.etiqueta}
                aria-current={seccionActiva === seccion.id ? 'true' : undefined}
                onClick={() => setSeccionActiva(seccion.id)}
              >
                <span className="config-nav-icon">
                  <Icono size={17} />
                </span>
                <span className="config-nav-copy">
                  <strong>{seccion.etiqueta}</strong>
                  <small>{seccion.detalle}</small>
                </span>
              </button>
            );
          })}
        </nav>

        <div className="config-content">
          {seccionActiva === 'apariencia' && (
            <section className="config-section">
              <div className="config-section-head">
                <span className="config-icon">
                  <IconPalette size={19} />
                </span>
                <div>
                  <h3>Apariencia</h3>
                  <p>Elegí cómo se ve C-Store POS en este equipo.</p>
                </div>
              </div>

              <div className="config-row">
                <div className="config-row-info">
                  <strong>modo oscuro</strong>
                  <small>
                    {modoOscuro
                      ? 'La interfaz está usando colores oscuros.'
                      : 'Activalo para reducir el brillo de la pantalla.'}
                  </small>
                </div>
                <button
                  type="button"
                  className={`theme-toggle ${modoOscuro ? 'activo' : ''}`}
                  role="switch"
                  aria-checked={modoOscuro}
                  aria-label="Modo oscuro"
                  onClick={() => onCambiarModo(!modoOscuro)}
                >
                  <span className="theme-toggle-thumb">
                    {modoOscuro ? <IconMoon size={13} /> : <IconSun size={13} />}
                  </span>
                </button>
              </div>
            </section>
          )}

          {seccionActiva === 'calendario' && (
            <section className="config-section">
              <div className="config-section-head">
                <span className="config-icon">
                  <IconCalendar size={19} />
                </span>
                <div>
                  <h3>Calendario de vencimientos</h3>
                  <p>Configurá los avisos y el mantenimiento de los productos vencidos.</p>
                </div>
              </div>

              <div className="field">
                <span className="label">¿Cuándo querés recibir notificaciones?</span>
                <div className="config-opciones">
                  <label htmlFor="aviso-inicio-mes">
                    <input
                      id="aviso-inicio-mes"
                      type="checkbox"
                      name="aviso-vencimientos"
                      value="inicio_mes"
                      checked={avisos.includes('inicio_mes')}
                      onChange={() => alternarAviso('inicio_mes')}
                    />
                    Al inicio del mes
                  </label>
                  <label htmlFor="aviso-inicio-semana">
                    <input
                      id="aviso-inicio-semana"
                      type="checkbox"
                      name="aviso-vencimientos"
                      value="inicio_semana"
                      checked={avisos.includes('inicio_semana')}
                      onChange={() => alternarAviso('inicio_semana')}
                    />
                    Al inicio de la semana (Lunes)
                  </label>
                  <label htmlFor="aviso-dia">
                    <input
                      id="aviso-dia"
                      type="checkbox"
                      name="aviso-vencimientos"
                      value="dia"
                      checked={avisos.includes('dia')}
                      onChange={() => alternarAviso('dia')}
                    />
                    En el día
                  </label>
                </div>
              </div>

              <div className="config-row">
                <div className="config-row-info">
                  <strong>Borrar del calendario al llegar el stock a 0</strong>
                  <small>
                    Al agotarse el stock, el producto se quita automáticamente del calendario.
                  </small>
                </div>
                <input
                  id="config-borrar-stock-cero"
                  type="checkbox"
                  checked={borrarStockCero}
                  onChange={(event) => setBorrarStockCero(event.target.checked)}
                />
              </div>
            </section>
          )}

          {seccionActiva === 'base' && esAdmin && (
            <section className="config-section">
              <div className="config-section-head">
                <span className="config-icon">
                  <IconDownload size={19} />
                </span>
                <div>
                  <h3>Base de datos</h3>
                  <p>Guardá una copia completa del archivo SQLite del sistema.</p>
                </div>
              </div>

              <div className="config-row">
                <div className="config-row-info">
                  <strong>Descargar base</strong>
                  <small>
                    Usá esta copia para migrar los datos a otra PC o para guardar un respaldo manual.
                  </small>
                </div>
                <button type="button" className="btn btn-secondary btn-sm" onClick={onDescargarBase}>
                  <IconDownload size={15} />
                  Descargar base
                </button>
              </div>
            </section>
          )}
        </div>
      </div>

      {errorConfig && (
        <div className="alert alert-error" role="alert">
          <IconAlert size={18} />
          <span>{errorConfig}</span>
        </div>
      )}

      <div className="config-footer">
        <button
          type="button"
          className="btn btn-primary btn-sm"
          onClick={guardarConfiguracion}
          disabled={guardandoConfig}
        >
          {guardandoConfig ? 'Guardando...' : 'Guardar configuración'}
        </button>
      </div>
    </section>
  );
}
