import { useEffect, useState } from 'react';
import {
  IconAlert,
  IconCheck,
  IconHistory,
  IconTag,
  IconTruck,
} from './Icons.jsx';
import { api } from '../api.js';
import { esProductoPeso, formatARS, normalizarProducto } from '../utils.js';

function StockBajoCard({ producto, variante }) {
  const peso = esProductoPeso(producto);
  const sinStock = producto.cantidad <= 0;
  const minimo = Number(producto.stock_minimo ?? 10);
  const faltan = Math.max(0, minimo - producto.cantidad);
  const porcentaje = Math.min(
    100,
    Math.max(4, Math.round((producto.cantidad / Math.max(1, minimo)) * 100))
  );
  const critico = variante === 'sin-stock' || sinStock;

  return (
    <article className={`stock-card ${critico ? 'critico' : ''}`}>
      <div className="stock-card-head">
        <h3 title={producto.nombre}>{producto.nombre}</h3>
        <span className="chip chip-category">
          <IconTag size={12} />
          {producto.categoria}
        </span>
      </div>

      <div className="stock-card-data">
        <strong>
          {formatARS(producto.precio)}
          {peso && producto.precioPorGramo ? <small> · {formatARS(producto.precioPorGramo)}/g</small> : null}
        </strong>
        <span className={`chip ${variante === 'sin-movimiento' ? 'stock-low' : critico ? 'stock-out' : 'stock-low'}`}>
          {variante === 'sin-movimiento' ? <IconHistory size={12} /> : <IconAlert size={12} />}
          {variante === 'sin-movimiento'
            ? 'Sin movimiento'
            : sinStock
              ? 'Sin stock'
              : peso
                ? `${producto.cantidad} u. · ${producto.gramosDisponibles ?? 0} g`
                : `${producto.cantidad} en stock`}
        </span>
      </div>

      <div className="stock-bar" aria-hidden="true">
        <span className="stock-fill" style={{ width: `${porcentaje}%` }} />
      </div>

      <p className="stock-card-alerta">
        {variante === 'sin-movimiento'
          ? 'Sin ventas en los últimos 30 días.'
          : sinStock
            ? `Reponé este producto para volver a venderlo. Stock mínimo: ${minimo}.`
            : `Faltan ${faltan} unidad${faltan === 1 ? '' : 'es'} para alcanzar el stock mínimo (${minimo}).`}
      </p>

      <div className="stock-card-foot">
        <span className="barcode" title="Código de barra">
          {producto.codigo_barras || 'Sin código'}
        </span>
      </div>
    </article>
  );
}

function ColumnaStock({ id, titulo, detalle, productos, variante, seleccionada, onSeleccionar }) {
  return (
    <section
      className={`stock-bajo-columna ${seleccionada ? 'seleccionada' : ''}`}
      id={`stock-columna-${id}`}
    >
      <div className="stock-bajo-columna-head">
        <div>
          <h2>{titulo}</h2>
          <p>{detalle}</p>
        </div>
        <div className="stock-bajo-columna-acciones">
          <span className="count-pill">{productos.length}</span>
          <button type="button" className="btn btn-ghost btn-sm" onClick={onSeleccionar}>
            {seleccionada ? 'Seleccionada' : 'Ver'}
          </button>
        </div>
      </div>

      {productos.length === 0 ? (
        <div className="stock-bajo-columna-vacio">No hay productos en esta condición.</div>
      ) : (
        <div className="stock-bajo-grid">
          {productos.map((producto) => (
            <StockBajoCard key={producto.id} producto={producto} variante={variante} />
          ))}
        </div>
      )}
    </section>
  );
}

export default function StockBajo({
  datos,
  cargando,
  columna = 'todas',
  onCambiarColumna,
  onIrAInventario,
  onIrAMovimientos,
}) {
  const [datosLocales, setDatosLocales] = useState(datos);

  useEffect(() => {
    let cancelado = false;
    api
      .getResumenStock()
      .then((respuesta) => {
        if (!cancelado) {
          setDatosLocales({
            ...respuesta,
            stockBajo: (respuesta.stockBajo ?? []).map(normalizarProducto),
            sinStock: (respuesta.sinStock ?? []).map(normalizarProducto),
            sinMovimiento: (respuesta.sinMovimiento ?? []).map(normalizarProducto),
          });
        }
      })
      .catch(() => {});
    return () => {
      cancelado = true;
    };
  }, []);

  const stockBajo = datosLocales?.stockBajo ?? [];
  const sinStock = datosLocales?.sinStock ?? [];
  const sinMovimiento = datosLocales?.sinMovimiento ?? [];
  const total = stockBajo.length + sinStock.length + sinMovimiento.length;
  const seleccionada = columna ?? 'todas';

  const columnas = [
    {
      id: 'bajo',
      titulo: 'Stock bajo',
      detalle: 'Por encima de 0 y por debajo del mínimo',
      productos: stockBajo,
      variante: 'bajo',
    },
    {
      id: 'sin-stock',
      titulo: 'Sin stock',
      detalle: 'Stock en 0 o negativo',
      productos: sinStock,
      variante: 'sin-stock',
    },
    {
      id: 'sin-movimiento',
      titulo: 'Productos sin movimiento',
      detalle: 'Sin ventas en los últimos 30 días',
      productos: sinMovimiento,
      variante: 'sin-movimiento',
    },
  ];

  return (
    <div className="stock-bajo">
      <div className="page-head">
        <div>
          <h1>Stock bajo</h1>
          <p>
            Productos por debajo del mínimo, sin stock y sin ventas en los últimos 30 días.
          </p>
        </div>
        <div className="page-head-actions">
          {seleccionada !== 'todas' && onCambiarColumna && (
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => onCambiarColumna('todas')}
            >
              Ver las 3 columnas
            </button>
          )}
          {onIrAMovimientos && (
            <button type="button" className="btn btn-primary btn-sm" onClick={onIrAMovimientos}>
              <IconTruck size={15} /> Reponer stock
            </button>
          )}
          <span className="count-pill">
            {total} {total === 1 ? 'producto' : 'productos'} en alerta
          </span>
        </div>
      </div>

      {cargando ? (
        <div className="stock-bajo-columnas">
          {columnas.map((seccion) => (
            <div key={seccion.id} className="stock-bajo-columna">
              <div className="skeleton stock-bajo-skeleton" />
            </div>
          ))}
        </div>
      ) : total === 0 ? (
        <div className="card empty-state">
          <span className="empty-icon success">
            <IconCheck size={28} />
          </span>
          <h2>Todo el stock está al día</h2>
          <p>No hay productos en alerta en este momento.</p>
          <button type="button" className="btn btn-secondary" onClick={onIrAInventario}>
            Ir al punto de venta
          </button>
        </div>
      ) : (
        <>
          {sinStock.length > 0 && (
            <div className="alert alert-error stock-bajo-alerta">
              <IconAlert size={18} />
              <span>
                {sinStock.length === 1
                  ? 'Hay 1 producto sin stock. Reponelo cuanto antes.'
                  : `Hay ${sinStock.length} productos sin stock. Reponelos cuanto antes.`}
              </span>
            </div>
          )}

          <div className="stock-bajo-columnas">
            {columnas.map((seccion) => (
              <ColumnaStock
                key={seccion.id}
                {...seccion}
                seleccionada={seleccionada === seccion.id}
                onSeleccionar={() => onCambiarColumna?.(seccion.id)}
              />
            ))}
          </div>
        </>
      )}
    </div>
  );
}
