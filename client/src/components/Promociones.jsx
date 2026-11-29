import { useEffect, useMemo, useRef, useState } from 'react';
import { toast } from 'react-toastify';
import { api } from '../api.js';
import Modal from './Modal.jsx';
import {
  IconAlert,
  IconCheck,
  IconEdit,
  IconImage,
  IconPlus,
  IconTag,
  IconTrash,
  IconX,
} from './Icons.jsx';
import { comprimirImagen, formatARS } from '../utils.js';

function PromocionForm({ promocion, productos, onGuardar, onCerrar }) {
  const [form, setForm] = useState({
    nombre: promocion?.nombre ?? '',
    imagen: promocion?.imagen ?? null,
    precio: promocion?.precio ?? '',
    items:
      promocion?.componentes?.map((componente) => ({
        productoId: componente.productoId,
        cantidad: componente.cantidad,
      })) ?? [{ productoId: '', cantidad: 1 }],
  });
  const [error, setError] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [procesandoImagen, setProcesandoImagen] = useState(false);
  const inputImagen = useRef(null);

  const opciones = useMemo(() => {
    const incluidos = new Set(promocion?.componentes?.map((componente) => componente.productoId) ?? []);
    return productos.filter(
      (producto) => Number(producto.activo) === 1 || incluidos.has(producto.id)
    );
  }, [productos, promocion]);

  const porId = useMemo(
    () => new Map(productos.map((producto) => [producto.id, producto])),
    [productos]
  );

  const precioSuelto = form.items.reduce((total, item) => {
    const producto = porId.get(Number(item.productoId));
    return total + (producto ? Number(producto.precio) * (Number(item.cantidad) || 0) : 0);
  }, 0);
  const precioPromo = Number(form.precio) || 0;
  const ahorro = Math.max(0, Math.round((precioSuelto - precioPromo) * 100) / 100);

  function cambiarItem(indice, campo, valor) {
    setForm((actual) => ({
      ...actual,
      items: actual.items.map((item, posicion) =>
        posicion === indice ? { ...item, [campo]: valor } : item
      ),
    }));
  }

  async function handleImagen(event) {
    const file = event.target.files?.[0];
    if (!file) return;
    setError('');
    if (!file.type.startsWith('image/')) {
      setError('El archivo seleccionado no es una imagen');
      event.target.value = '';
      return;
    }
    if (file.size > 4 * 1024 * 1024) {
      setError('La imagen no puede superar los 4 MB');
      event.target.value = '';
      return;
    }
    setProcesandoImagen(true);
    try {
      const dataUrl = await comprimirImagen(file);
      setForm((actual) => ({ ...actual, imagen: dataUrl }));
    } catch (err) {
      setError(err.message);
    } finally {
      setProcesandoImagen(false);
      if (inputImagen.current) inputImagen.current.value = '';
    }
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');

    if (!form.nombre.trim()) {
      setError('Ingresá el nombre de la promoción');
      return;
    }
    if (form.precio === '' || !Number.isFinite(Number(form.precio)) || Number(form.precio) < 0) {
      setError('Ingresá un precio válido');
      return;
    }
    if (form.items.length === 0) {
      setError('Agregá al menos un producto');
      return;
    }

    const agrupados = new Map();
    for (const item of form.items) {
      const productoId = Number(item.productoId);
      const cantidad = Number(item.cantidad);
      if (!productoId) {
        setError('Elegí un producto para cada fila');
        return;
      }
      if (!Number.isInteger(cantidad) || cantidad <= 0) {
        setError('Las cantidades deben ser enteros mayores que 0');
        return;
      }
      const producto = porId.get(productoId);
      if (!producto) {
        setError('Uno de los productos ya no está disponible');
        return;
      }
      agrupados.set(productoId, (agrupados.get(productoId) ?? 0) + cantidad);
    }

    setEnviando(true);
    try {
      await onGuardar(
        {
          nombre: form.nombre.trim(),
          imagen: form.imagen,
          precio: Number(form.precio),
          items: [...agrupados].map(([productoId, cantidad]) => ({ productoId, cantidad })),
        },
        promocion?.id ?? null
      );
      onCerrar?.();
    } catch (err) {
      setError(err.message);
    } finally {
      setEnviando(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="formulario promocion-form">
      <div className="promocion-form-grid">
        <div className="field promocion-form-nombre">
          <label htmlFor="promocion-nombre">Nombre de la promoción</label>
          <input
            id="promocion-nombre"
            value={form.nombre}
            maxLength={120}
            onChange={(event) => setForm((actual) => ({ ...actual, nombre: event.target.value }))}
            placeholder="Ej: Combo cafetera + café"
          />
        </div>

        <div className="field producto-form-imagen promocion-form-imagen">
          <span className="label">Imagen</span>
          {form.imagen ? (
            <div className="imagen-preview">
              <img src={form.imagen} alt="Vista previa de la promoción" />
              <div className="imagen-preview-acciones">
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() => inputImagen.current?.click()}
                >
                  Cambiar
                </button>
                <button
                  type="button"
                  className="btn btn-danger-ghost btn-sm"
                  onClick={() => setForm((actual) => ({ ...actual, imagen: null }))}
                >
                  <IconX size={15} /> Quitar
                </button>
              </div>
            </div>
          ) : (
            <button
              type="button"
              className="upload-box upload-box-compact"
              onClick={() => inputImagen.current?.click()}
              disabled={procesandoImagen}
            >
              <IconImage size={22} />
              <span>{procesandoImagen ? 'Procesando imagen...' : 'Subir imagen'}</span>
              <small>JPG, PNG o WEBP · se comprime automáticamente</small>
            </button>
          )}
          <input
            ref={inputImagen}
            type="file"
            accept="image/*"
            onChange={handleImagen}
            hidden
          />
        </div>

        <div className="field promocion-form-precio">
          <label htmlFor="promocion-precio">Precio de la promo</label>
          <input
            id="promocion-precio"
            type="number"
            min="0"
            step="0.01"
            value={form.precio}
            onChange={(event) => setForm((actual) => ({ ...actual, precio: event.target.value }))}
            placeholder="0.00"
          />
        </div>
      </div>

      <fieldset className="promocion-items">
        <legend>Productos y cantidad</legend>
        {form.items.map((item, indice) => (
          <div className="promocion-item-row" key={indice}>
            <select
              aria-label={`Producto ${indice + 1}`}
              value={item.productoId}
              onChange={(event) => cambiarItem(indice, 'productoId', event.target.value)}
            >
              <option value="">Seleccioná un producto</option>
              {opciones.map((producto) => (
                <option key={producto.id} value={producto.id}>
                  {producto.nombre} · {formatARS(producto.precio)}
                </option>
              ))}
            </select>
            <input
              type="number"
              min="1"
              step="1"
              aria-label={`Cantidad ${indice + 1}`}
              value={item.cantidad}
              onChange={(event) => cambiarItem(indice, 'cantidad', event.target.value)}
            />
            <button
              type="button"
              className="btn btn-danger-ghost btn-sm"
              aria-label={`Quitar producto ${indice + 1}`}
              onClick={() =>
                setForm((actual) => ({
                  ...actual,
                  items: actual.items.filter((_, posicion) => posicion !== indice),
                }))
              }
            >
              <IconTrash size={15} />
            </button>
          </div>
        ))}
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          onClick={() =>
            setForm((actual) => ({
              ...actual,
              items: [...actual.items, { productoId: '', cantidad: 1 }],
            }))
          }
        >
          <IconPlus size={15} /> Agregar producto
        </button>
      </fieldset>

      <div className="promocion-totales">
        <div>
          <span>Precio suelto</span>
          <strong>{formatARS(precioSuelto)}</strong>
        </div>
        <div>
          <span>Precio de la promo</span>
          <strong>{formatARS(precioPromo)}</strong>
        </div>
        <div className="promocion-ahorro">
          <span>Lo que ahorra el cliente</span>
          <strong>{formatARS(ahorro)}</strong>
        </div>
      </div>

      {error && (
        <div className="alert alert-error" role="alert">
          <IconAlert size={18} /> <span>{error}</span>
        </div>
      )}

      <div className="formulario-actions">
        <button type="button" className="btn btn-ghost" onClick={onCerrar}>
          Cancelar
        </button>
        <button type="submit" className="btn btn-primary" disabled={enviando}>
          <IconCheck size={16} /> {enviando ? 'Guardando...' : 'Guardar promoción'}
        </button>
      </div>
    </form>
  );
}

function PromocionCard({ promocion, onEditar, onCambiarEstado }) {
  const activo = Number(promocion.activo) === 1;
  return (
    <article className={`promocion-card ${activo ? '' : 'deshabilitada'}`}>
      <div className="promocion-card-media">
        {promocion.imagen ? (
          <img src={promocion.imagen} alt={promocion.nombre} loading="lazy" />
        ) : (
          <div className="product-placeholder">
            <span>{promocion.nombre.slice(0, 2).toUpperCase()}</span>
            <IconImage size={22} />
          </div>
        )}
        {!activo && <span className="media-tag">Desactivada</span>}
      </div>
      <div className="promocion-card-body">
        <div className="product-heading">
          <h3 title={promocion.nombre}>{promocion.nombre}</h3>
          <span className="chip chip-category">
            <IconTag size={12} /> Promoción
          </span>
        </div>
        <div className="promocion-componentes">
          {promocion.componentes?.length ? (
            promocion.componentes.map((componente) => (
              <span key={componente.productoId}>
                {componente.cantidad} × {componente.nombre}
              </span>
            ))
          ) : (
            <span>Sin productos configurados</span>
          )}
        </div>
        <div className="promocion-precios">
          <div>
            <small>Precio suelto</small>
            <span className="precio-suelto">{formatARS(promocion.precioSuelto)}</span>
          </div>
          <div>
            <small>Precio promo</small>
            <strong>{formatARS(promocion.precio)}</strong>
          </div>
          <div>
            <small>Ahorro</small>
            <strong className="promo-ahorro">{formatARS(promocion.ahorro)}</strong>
          </div>
        </div>
        <div className="promocion-card-foot">
          <span className={`chip ${promocion.cantidad > 0 ? 'stock-ok' : 'stock-out'}`}>
            {promocion.cantidad} disponibles
          </span>
          <div className="promocion-acciones">
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => onEditar(promocion)}>
              <IconEdit size={15} /> Modificar
            </button>
            <button
              type="button"
              className={`btn btn-sm ${activo ? 'btn-danger-ghost' : 'btn-primary'}`}
              onClick={() => onCambiarEstado(promocion)}
            >
              {activo ? 'Desactivar' : 'Activar'}
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}

export default function Promociones({
  promociones,
  productos,
  refreshKey,
  cargando,
  onGuardar,
  onCambiarEstado,
}) {
  const [modal, setModal] = useState(null);
  const [productosLocales, setProductosLocales] = useState(productos ?? []);

  useEffect(() => {
    let cancelado = false;
    api
      .getProductos()
      .then((datos) => {
        if (!cancelado) {
          setProductosLocales(
            datos.filter(
              (producto) =>
                Number(producto.esPromocion ?? producto.es_promocion) !== 1 &&
                producto.tipo === 'unidad'
            )
          );
        }
      })
      .catch(() => {});
    return () => {
      cancelado = true;
    };
  }, [refreshKey]);

  async function cambiarEstado(promocion) {
    try {
      await onCambiarEstado(promocion);
    } catch (err) {
      toast.error(err.message);
    }
  }

  return (
    <div className="promociones-page">
      <div className="page-head">
        <div>
          <h1>Promociones</h1>
          <p>Combinaciones de productos con un precio especial. Aparecen en el inventario como un producto más.</p>
        </div>
        <div className="page-head-actions">
          <button type="button" className="btn btn-primary" onClick={() => setModal({ promocion: null })}>
            <IconPlus size={16} /> Crear promoción
          </button>
          <span className="count-pill">
            {promociones.length} {promociones.length === 1 ? 'promoción' : 'promociones'}
          </span>
        </div>
      </div>

      {cargando ? (
        <div className="promociones-grid">
          {Array.from({ length: 3 }).map((_, indice) => (
            <div key={indice} className="skeleton promocion-skeleton" />
          ))}
        </div>
      ) : promociones.length === 0 ? (
        <div className="card empty-state">
          <span className="empty-icon success">
            <IconTag size={28} />
          </span>
          <h2>No hay promociones creadas</h2>
          <p>Creá una promoción para agrupar productos con un precio especial.</p>
          <button type="button" className="btn btn-secondary" onClick={() => setModal({ promocion: null })}>
            Crear la primera promoción
          </button>
        </div>
      ) : (
        <div className="promociones-grid">
          {promociones.map((promocion) => (
            <PromocionCard
              key={promocion.id}
              promocion={promocion}
              onEditar={(item) => setModal({ promocion: item })}
              onCambiarEstado={cambiarEstado}
            />
          ))}
        </div>
      )}

      {modal && (
        <Modal
          titulo={modal.promocion ? 'Modificar promoción' : 'Crear promoción'}
          subtitulo="Elegí los productos, las cantidades y el precio especial"
          icono={<IconTag size={18} />}
          size="xl"
          onCerrar={() => setModal(null)}
        >
          <PromocionForm
            promocion={modal.promocion}
            productos={productosLocales}
            onGuardar={onGuardar}
            onCerrar={() => setModal(null)}
          />
        </Modal>
      )}
    </div>
  );
}
