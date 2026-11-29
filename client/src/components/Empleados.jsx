import { useState } from 'react';
import ConfirmModal from './ConfirmModal.jsx';
import {
  IconAlert,
  IconEdit,
  IconTrash,
  IconUserPlus,
  IconUsers,
} from './Icons.jsx';
import { formatFechaCorta, formatHora } from '../utils.js';

const PERMISOS_USUARIO = [
  { id: 'inventario', etiqueta: 'Punto de venta' },
  { id: 'stock-bajo', etiqueta: 'Stock bajo' },
  { id: 'movimientos', etiqueta: 'Stock' },
  { id: 'estadisticas', etiqueta: 'Estadísticas' },
  { id: 'clientes', etiqueta: 'Clientes' },
  { id: 'caja', etiqueta: 'Caja' },
  { id: 'turnos', etiqueta: 'Turnos' },
  { id: 'categorias', etiqueta: 'Productos' },
  { id: 'proveedores', etiqueta: 'Proveedores' },
  { id: 'vencimientos', etiqueta: 'Vencimientos' },
  { id: 'promociones', etiqueta: 'Promociones' },
];

const PERMISOS_EMPLEADO = [
  'inventario',
  'stock-bajo',
  'clientes',
  'caja',
  'vencimientos',
];

const PERMISOS_ENCARGADO = [...PERMISOS_EMPLEADO, 'turnos'];

function rolEtiqueta(rol) {
  if (rol === 'admin') return 'Admin';
  if (rol === 'encargado') return 'Encargado';
  return 'Empleado';
}

export default function Empleados({
  usuarios,
  cargando,
  usuarioActual,
  onCreate,
  onUpdate,
  onDelete,
}) {
  const [nombre, setNombre] = useState('');
  const [password, setPassword] = useState('');
  const [confirmarPassword, setConfirmarPassword] = useState('');
  const [rol, setRol] = useState('empleado');
  const [permisos, setPermisos] = useState([...PERMISOS_EMPLEADO]);
  const [editandoId, setEditandoId] = useState(null);
  const [error, setError] = useState('');
  const [guardando, setGuardando] = useState(false);
  const [usuarioAEliminar, setUsuarioAEliminar] = useState(null);
  const [eliminando, setEliminando] = useState(false);
  const [errorEliminar, setErrorEliminar] = useState('');

  function reiniciarFormulario() {
    setNombre('');
    setPassword('');
    setConfirmarPassword('');
    setRol('empleado');
    setPermisos([...PERMISOS_EMPLEADO]);
    setEditandoId(null);
    setError('');
  }

  function prepararEdicion(usuario) {
    setNombre(usuario.nombre);
    setPassword('');
    setConfirmarPassword('');
    setRol(usuario.rol);
    setPermisos(
      usuario.rol === 'encargado' && Array.isArray(usuario.permisos) && usuario.permisos.length
        ? PERMISOS_USUARIO.filter(({ id }) => usuario.permisos.includes(id)).map(({ id }) => id)
        : [...PERMISOS_EMPLEADO]
    );
    setEditandoId(usuario.id);
    setError('');
  }

  function alternarPermiso(valor) {
    if (PERMISOS_ENCARGADO.includes(valor)) return;
    setPermisos((actual) =>
      actual.includes(valor) ? actual.filter((item) => item !== valor) : [...actual, valor]
    );
  }

  async function guardarUsuario(event) {
    event.preventDefault();
    setError('');

    if (!nombre.trim()) {
      setError('Ingresá el nombre del usuario');
      return;
    }
    if (!editandoId && !password) {
      setError('Ingresá la contraseña');
      return;
    }
    if (password !== confirmarPassword) {
      setError('Las contraseñas no coinciden');
      return;
    }

    const datos = {
      nombre: nombre.trim(),
      rol,
      ...(rol === 'encargado' ? { permisos } : {}),
      ...(password ? { password, confirmarPassword } : {}),
    };

    setGuardando(true);
    try {
      if (editandoId) await onUpdate(editandoId, datos);
      else await onCreate(datos);
      reiniciarFormulario();
    } catch (err) {
      setError(err.message);
    } finally {
      setGuardando(false);
    }
  }

  async function confirmarEliminacion() {
    if (!usuarioAEliminar) return;
    setErrorEliminar('');
    setEliminando(true);
    try {
      await onDelete(usuarioAEliminar.id);
      setUsuarioAEliminar(null);
      if (editandoId === usuarioAEliminar.id) reiniciarFormulario();
    } catch (err) {
      setErrorEliminar(err.message);
    } finally {
      setEliminando(false);
    }
  }

  return (
    <div className="empleados-page">
      <header className="page-head">
        <div>
          <h1>Empleados</h1>
          <p>Gestioná las cuentas de la cuenta y revisá los turnos de caja de cada usuario.</p>
        </div>
      </header>

      <div className="empleados-layout">
        <section className="empleados-listado card">
          <div className="empleados-listado-head">
            <IconUsers size={18} />
            <div>
              <h2>Cuentas y turnos</h2>
              <p>{usuarios.length} usuarios registrados</p>
            </div>
          </div>

          <div className="empleados-lista" id="usuarios-lista">
            {cargando ? (
              <p className="config-vacio">Cargando empleados...</p>
            ) : usuarios.length === 0 ? (
              <p className="config-vacio">Todavía no hay usuarios cargados.</p>
            ) : (
              usuarios.map((usuario) => {
                const turnos = Array.isArray(usuario.turnos) ? usuario.turnos : [];
                return (
                  <article
                    className={`empleado-card ${editandoId === usuario.id ? 'editando' : ''}`}
                    key={usuario.id}
                  >
                    <div className="empleado-card-head">
                      <div className="empleado-identidad">
                        <strong>{usuario.nombre}</strong>
                        <span className={`config-rol ${usuario.rol}`}>{rolEtiqueta(usuario.rol)}</span>
                      </div>
                      <div className="config-usuario-acciones">
                        <button
                          type="button"
                          className="icon-button"
                          title={`Editar ${usuario.nombre}`}
                          aria-label={`Editar ${usuario.nombre}`}
                          onClick={() => prepararEdicion(usuario)}
                        >
                          <IconEdit size={16} />
                        </button>
                        <button
                          type="button"
                          className="icon-button danger"
                          title={
                            usuario.id === usuarioActual?.id
                              ? 'No podés eliminar tu propio usuario'
                              : `Eliminar ${usuario.nombre}`
                          }
                          aria-label={`Eliminar ${usuario.nombre}`}
                          disabled={usuario.id === usuarioActual?.id}
                          onClick={() => setUsuarioAEliminar(usuario)}
                        >
                          <IconTrash size={16} />
                        </button>
                      </div>
                    </div>

                    <div className="empleado-turnos-resumen">
                      <span>
                        <strong>{usuario.turnosAbiertos ?? 0}</strong> turnos abiertos
                      </span>
                      <span>
                        <strong>{usuario.turnosCerrados ?? 0}</strong> turnos cerrados
                      </span>
                    </div>

                    <div className="empleado-turnos">
                      {turnos.length === 0 ? (
                        <p className="empleado-sin-turnos">Sin turnos registrados</p>
                      ) : (
                        <ul>
                          {turnos.map((turno, indice) => (
                            <li key={`${turno.id}-${indice}`}>
                              <span className="turno-dia">{formatFechaCorta(turno.dia)}</span>
                              <span className="turno-horario">
                                Apertura <strong>{formatHora(turno.fechaApertura)}</strong>
                              </span>
                              <span className="turno-horario">
                                Cierre{' '}
                                <strong>
                                  {turno.fechaCierre ? formatHora(turno.fechaCierre) : 'En curso'}
                                </strong>
                              </span>
                              <span className="turno-participacion">{turno.participacion}</span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  </article>
                );
              })
            )}
          </div>
        </section>

        <aside className="empleados-form card">
          <form className="config-usuario-form" onSubmit={guardarUsuario}>
            <div className="config-form-head">
              <IconUserPlus size={17} />
              <strong>{editandoId ? 'Editar usuario' : 'Registrar nuevo usuario'}</strong>
            </div>

            <div className="form-row">
              <div className="field">
                <label htmlFor="usuario-nombre">Nombre</label>
                <input
                  id="usuario-nombre"
                  type="text"
                  maxLength={60}
                  value={nombre}
                  onChange={(event) => setNombre(event.target.value)}
                  disabled={guardando}
                />
              </div>
              <div className="field">
                <label htmlFor="usuario-rol">Rol</label>
                <select
                  id="usuario-rol"
                  value={rol}
                  onChange={(event) => {
                    const nuevoRol = event.target.value;
                    setRol(nuevoRol);
                    if (nuevoRol === 'encargado') setPermisos([...PERMISOS_ENCARGADO]);
                  }}
                  disabled={guardando}
                >
                  <option value="empleado">Empleado</option>
                  <option value="encargado">Encargado</option>
                  <option value="admin">Admin</option>
                </select>
              </div>
            </div>

            <div className="form-row">
              <div className="field">
                <label htmlFor="usuario-password">
                  {editandoId ? 'Nueva contraseña (opcional)' : 'Contraseña'}
                </label>
                <input
                  id="usuario-password"
                  type="password"
                  autoComplete="new-password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  disabled={guardando}
                />
              </div>
              <div className="field">
                <label htmlFor="usuario-confirmar">Confirmar contraseña</label>
                <input
                  id="usuario-confirmar"
                  type="password"
                  autoComplete="new-password"
                  value={confirmarPassword}
                  onChange={(event) => setConfirmarPassword(event.target.value)}
                  disabled={guardando}
                />
              </div>
            </div>

            {rol === 'encargado' && (
              <div className="field" id="usuario-permisos-field">
                <span className="label">Secciones permitidas</span>
                <div className="config-opciones" id="usuario-permisos">
                  {PERMISOS_USUARIO.map(({ id, etiqueta }) => (
                    <label key={id} htmlFor={`usuario-permiso-${id}`}>
                      <input
                        id={`usuario-permiso-${id}`}
                        type="checkbox"
                        checked={permisos.includes(id)}
                        onChange={() => alternarPermiso(id)}
                        disabled={guardando || PERMISOS_ENCARGADO.includes(id)}
                      />
                      {etiqueta}
                    </label>
                  ))}
                </div>
                <small className="config-ayuda">
                  Punto de venta, Stock bajo, Clientes, Caja, Turnos y Vencimientos siempre quedan
                  habilitados.
                </small>
              </div>
            )}

            {error && (
              <div className="alert alert-error" role="alert">
                <IconAlert size={18} />
                <span>{error}</span>
              </div>
            )}

            <div className="config-form-actions">
              {editandoId && (
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={reiniciarFormulario}
                  disabled={guardando}
                >
                  Cancelar edición
                </button>
              )}
              <button
                type="submit"
                className="btn btn-primary btn-sm"
                disabled={guardando}
                id="usuario-guardar"
              >
                {guardando
                  ? 'Guardando...'
                  : editandoId
                    ? 'Guardar cambios'
                    : 'Registrar usuario'}
              </button>
            </div>
          </form>
        </aside>
      </div>

      {usuarioAEliminar && (
        <ConfirmModal
          titulo="Eliminar usuario"
          mensaje={`¿Eliminar a "${usuarioAEliminar.nombre}"?`}
          detalle="Las cajas que abrió o cerró van a mostrar “Usuario eliminado”."
          textoConfirmar="Eliminar usuario"
          onConfirmar={confirmarEliminacion}
          onCerrar={() => setUsuarioAEliminar(null)}
          cargando={eliminando}
          error={errorEliminar}
        />
      )}
    </div>
  );
}
