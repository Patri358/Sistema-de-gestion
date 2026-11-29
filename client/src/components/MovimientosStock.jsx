import { useEffect, useState } from 'react';
import { toast } from 'react-toastify';
import { api } from '../api.js';
import IngresoMercaderiaModal from './IngresoMercaderiaModal.jsx';
import BajaProductoModal from './BajaProductoModal.jsx';
import {
  IconAlert,
  IconBox,
  IconHistory,
  IconPlus,
  IconRefresh,
  IconSearch,
  IconTrash,
  IconTruck,
  IconWallet,
} from './Icons.jsx';
import { formatARS, formatFechaCorta, formatHora } from '../utils.js';

const TIPOS = {
  ajuste: 'Ajuste manual',
  baja: 'producto dado de baja',
  alta: 'Alta de producto',
  venta: 'Venta',
  edicion_venta: 'Edición de venta',
};

function esBaja(movimiento) {
  if (movimiento.tipo === 'baja') return true;
  if (movimiento.tipo !== 'ajuste') return false;
  return (
    ['Vencimiento', 'Producto vencido', 'Rotura'].includes(movimiento.motivo) ||
    movimiento.motivo?.startsWith('Otro:')
  );
}

function numeroMovimiento(movimiento) {
  const movido = movimiento.cantidadMovimiento;
  if (movido !== null && movido !== undefined) {
    const valor = Math.abs(Number(movido)) || 0;
    return movimiento.tipo === 'ingreso' ? valor : -valor;
  }
  return Number(movimiento.delta) || 0;
}

function FilaMovimiento({ movimiento }) {
  const numero = numeroMovimiento(movimiento);
  const positivo = numero > 0;
  return (
    <div className="movimiento-row">
      <div className="movimiento-fecha">
        <strong>{formatFechaCorta(movimiento.dia)}</strong>
        <small>{formatHora(movimiento.fecha)}</small>
      </div>
      <div className="movimiento-producto">
        <strong>{movimiento.productoNombre}</strong>
        <small>{TIPOS[movimiento.tipo] ?? movimiento.tipo}</small>
      </div>
      <div className="movimiento-motivo" title={movimiento.motivo}>
        {movimiento.motivo}
      </div>
      <div className={`movimiento-cantidad ${positivo ? 'ingreso' : 'egreso'}`}>
        <strong>
          {positivo ? '+' : ''}
          {numero}
        </strong>
        <small>
          {movimiento.cantidadAnterior} → {movimiento.cantidadNueva}
        </small>
      </div>
    </div>
  );
}

function BotonMostrarMas({ onClick }) {
  return (
    <button type="button" className="btn btn-ghost btn-sm mostrar-mas" onClick={onClick}>
      Mostrar mas
    </button>
  );
}

function TarjetaStock({ titulo, valor, detalle, Icono, tono, onClick, columna }) {
  const contenido = (
    <>
      <span className={`stock-metrica-icono ${tono}`}>
        <Icono size={18} />
      </span>
      <span className="stock-metrica-texto">
        <small>{titulo}</small>
        <strong>{valor}</strong>
        <span>{detalle}</span>
      </span>
    </>
  );

  if (!onClick) {
    return (
      <article className="stock-metrica stock-metrica-valor" data-columna={columna}>
        {contenido}
      </article>
    );
  }

  return (
    <button
      type="button"
      className={`stock-metrica ${tono}`}
      data-columna={columna}
      onClick={onClick}
    >
      {contenido}
    </button>
  );
}

export default function MovimientosStock({ refreshKey, resumen: resumenInicial, onIrAStockBajo }) {
  const [movimientos, setMovimientos] = useState([]);
  const [ingresos, setIngresos] = useState([]);
  const [productos, setProductos] = useState([]);
  const [categorias, setCategorias] = useState([]);
  const [productoId, setProductoId] = useState('');
  const [categoria, setCategoria] = useState('');
  const [fechaDesde, setFechaDesde] = useState('');
  const [fechaHasta, setFechaHasta] = useState('');
  const [filtrosAplicados, setFiltrosAplicados] = useState({
    productoId: '',
    categoria: '',
    fechaDesde: '',
    fechaHasta: '',
  });
  const [verTodasCargas, setVerTodasCargas] = useState(false);
  const [verTodasBajas, setVerTodasBajas] = useState(false);
  const [verTodoHistorial, setVerTodoHistorial] = useState(false);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');
  const [recarga, setRecarga] = useState(0);
  const [mostrandoIngreso, setMostrandoIngreso] = useState(false);
  const [mostrandoBaja, setMostrandoBaja] = useState(false);
  const [resumen, setResumen] = useState(
    resumenInicial ?? {
      activos: 0,
      stockBajo: [],
      sinStock: [],
      sinMovimiento: [],
      valorInventario: 0,
    }
  );
  const datosStock = {
    activos: resumen?.activos ?? 0,
    stockBajo: resumen?.stockBajo ?? [],
    sinStock: resumen?.sinStock ?? [],
    sinMovimiento: resumen?.sinMovimiento ?? [],
    valorInventario: resumen?.valorInventario ?? 0,
  };

  useEffect(() => {
    let cancelado = false;
    setCargando(true);
    setError('');

    Promise.all([
      api.getMovimientosStock(),
      api.getProductos(),
      api.getCategorias(),
      api.getResumenStock(),
    ])
      .then(([datos, listaProductos, listaCategorias, datosResumen]) => {
        if (cancelado) return;
        setMovimientos(datos.movimientos ?? []);
        setIngresos(datos.ingresos ?? []);
        setProductos(listaProductos);
        setCategorias(listaCategorias);
        setResumen(datosResumen);
      })
      .catch((err) => {
        if (!cancelado) setError(err.message);
      })
      .finally(() => {
        if (!cancelado) setCargando(false);
      });

    return () => {
      cancelado = true;
    };
  }, [refreshKey, recarga]);

  const bajas = movimientos.filter(esBaja);
  const productosPorId = new Map(productos.map((producto) => [producto.id, producto]));

  function coincideProductoYCategoria(id) {
    if (filtrosAplicados.productoId && Number(id) !== Number(filtrosAplicados.productoId)) {
      return false;
    }
    if (filtrosAplicados.categoria) {
      const producto = productosPorId.get(id);
      if (
        producto?.categoria?.toLocaleLowerCase('es') !==
        filtrosAplicados.categoria.toLocaleLowerCase('es')
      ) {
        return false;
      }
    }
    return true;
  }

  function coincideFecha(dia) {
    if (!filtrosAplicados.fechaDesde && !filtrosAplicados.fechaHasta) return true;
    const desde = filtrosAplicados.fechaDesde || filtrosAplicados.fechaHasta;
    const hasta = filtrosAplicados.fechaHasta || filtrosAplicados.fechaDesde;
    const fecha = dia ?? '';
    return fecha >= desde && fecha <= hasta;
  }

  function coincideFiltros(movimiento) {
    return (
      coincideProductoYCategoria(movimiento.productoId) && coincideFecha(movimiento.dia)
    );
  }

  const ingresosFiltrados = ingresos.filter(
    (lote) =>
      coincideFecha(lote.dia) &&
      lote.items.some((item) => coincideProductoYCategoria(item.productoId))
  );
  const bajasFiltradas = bajas.filter(coincideFiltros);
  const movimientosFiltrados = movimientos.filter(coincideFiltros);
  const cargasVisibles = verTodasCargas ? ingresosFiltrados : ingresosFiltrados.slice(0, 10);
  const bajasVisibles = verTodasBajas ? bajasFiltradas : bajasFiltradas.slice(0, 10);
  const historialVisible = verTodoHistorial
    ? movimientosFiltrados
    : movimientosFiltrados.slice(0, 10);

  function ejecutarBusqueda() {
    setFiltrosAplicados({ productoId, categoria, fechaDesde, fechaHasta });
    setVerTodasCargas(false);
    setVerTodasBajas(false);
    setVerTodoHistorial(false);
  }

  function borrarFiltros() {
    const filtrosVacios = { productoId: '', categoria: '', fechaDesde: '', fechaHasta: '' };
    setFiltrosAplicados(filtrosVacios);
    setProductoId('');
    setCategoria('');
    setFechaDesde('');
    setFechaHasta('');
    setVerTodasCargas(false);
    setVerTodasBajas(false);
    setVerTodoHistorial(false);
  }

  async function registrarIngreso(items) {
    await api.registrarIngresoMercaderia(items);
    toast.success('Ingreso de mercadería registrado');
    setRecarga((valor) => valor + 1);
  }

  async function registrarBaja(datos) {
    await api.darBajaProducto(datos);
    toast.success('Baja registrada');
    setRecarga((valor) => valor + 1);
  }

  function unidadProducto(productoIdItem) {
    const producto = productos.find((item) => item.id === productoIdItem);
    return producto?.tipo === 'peso' ? 'g' : 'u.';
  }

  return (
    <div className="movimientos-page">
      <div className="page-head">
        <div>
          <h1>Stock</h1>
          <p>
            Historial de entradas y salidas con el motivo, la fecha y la hora de cada cambio.
          </p>
        </div>

        <div className="movimientos-controls">
          <div className="movimientos-actions">
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => setMostrandoIngreso(true)}
            >
              <IconPlus size={15} /> Ingreso de mercadería
            </button>
            <button
              type="button"
              className="btn btn-danger-ghost btn-sm"
              onClick={() => setMostrandoBaja(true)}
            >
              <IconTrash size={15} /> Dar de baja un producto
            </button>
          </div>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={() => setRecarga((valor) => valor + 1)}
          >
            <IconRefresh size={16} /> Actualizar
          </button>
        </div>
      </div>

      {error && (
        <div className="alert alert-error" role="alert">
          <IconAlert size={18} />
          <span>{error}</span>
        </div>
      )}

      <section className="stock-metricas" aria-label="Resumen de stock">
        <TarjetaStock
          titulo="Productos activos"
          valor={datosStock.activos}
          detalle="Habilitados para vender"
          Icono={IconBox}
          tono="azul"
          columna="todas"
          onClick={() => onIrAStockBajo?.('todas')}
        />
        <TarjetaStock
          titulo="Stock bajo"
          valor={datosStock.stockBajo.length}
          detalle="Por debajo del stock mínimo"
          Icono={IconAlert}
          tono="ambar"
          columna="bajo"
          onClick={() => onIrAStockBajo?.('bajo')}
        />
        <TarjetaStock
          titulo="Sin stock"
          valor={datosStock.sinStock.length}
          detalle="Stock en 0 o negativo"
          Icono={IconTrash}
          tono="rojo"
          columna="sin-stock"
          onClick={() => onIrAStockBajo?.('sin-stock')}
        />
        <TarjetaStock
          titulo="Productos sin movimiento"
          valor={datosStock.sinMovimiento.length}
          detalle="Sin ventas en los últimos 30 días"
          Icono={IconHistory}
          tono="violeta"
          columna="sin-movimiento"
          onClick={() => onIrAStockBajo?.('sin-movimiento')}
        />
        <TarjetaStock
          titulo="Valor del inventario"
          valor={formatARS(datosStock.valorInventario)}
          detalle="Stock × precio de venta"
          Icono={IconWallet}
          tono="verde"
          columna="valor"
        />
      </section>

      <div className="movimientos-filtros" aria-label="Filtros de movimientos">
        <div className="field">
          <label htmlFor="movimientos-producto">Producto</label>
          <select
            id="movimientos-producto"
            value={productoId}
            onChange={(e) => setProductoId(e.target.value)}
          >
            <option value="">Todos los productos</option>
            {productos.map((producto) => (
              <option key={producto.id} value={producto.id}>
                {producto.nombre}
              </option>
            ))}
          </select>
        </div>
        <div className="field">
          <label htmlFor="movimientos-categoria">Categoría</label>
          <select
            id="movimientos-categoria"
            value={categoria}
            onChange={(e) => setCategoria(e.target.value)}
          >
            <option value="">Todas las categorías</option>
            {categorias.map((item) => (
              <option key={item.id} value={item.nombre}>
                {item.nombre}
              </option>
            ))}
          </select>
        </div>
        <div className="field">
          <label htmlFor="movimientos-desde">Desde</label>
          <input
            id="movimientos-desde"
            type="date"
            value={fechaDesde}
            onChange={(e) => setFechaDesde(e.target.value)}
          />
        </div>
        <div className="field">
          <label htmlFor="movimientos-hasta">Hasta</label>
          <input
            id="movimientos-hasta"
            type="date"
            value={fechaHasta}
            onChange={(e) => setFechaHasta(e.target.value)}
          />
        </div>
        <button
          type="button"
          className="btn btn-primary btn-sm movimientos-buscar"
          onClick={ejecutarBusqueda}
        >
          <IconSearch size={16} /> Buscar
        </button>
        <button
          type="button"
          className="btn btn-ghost btn-sm movimientos-buscar"
          onClick={borrarFiltros}
        >
          Borrar filtros
        </button>
      </div>

      <section className="card movimientos-card" id="ingresos-por-lote">
        <div className="movimientos-card-head">
          <div>
            <h2>Productos cargados</h2>
            <small>Los productos cargados juntos se agrupan por lote</small>
          </div>
          <span className="count-pill">
            {ingresosFiltrados.length}{' '}
            {ingresosFiltrados.length === 1 ? 'lote' : 'lotes'}
          </span>
        </div>

        {cargando ? (
          <div className="movimientos-lista">
            {Array.from({ length: 2 }).map((_, indice) => (
              <div key={indice} className="movimiento-row skeleton-movimiento" />
            ))}
          </div>
        ) : ingresosFiltrados.length === 0 ? (
          <div className="empty-state inline">
            <span className="empty-icon">
              <IconTruck size={26} />
            </span>
            <h3>
              {ingresos.length === 0
                ? 'No hay productos cargados'
                : 'Ningún lote coincide con los filtros'}
            </h3>
            <p>
              {ingresos.length === 0
                ? 'Usá Ingreso de mercadería para cargar lotes nuevos en el stock.'
                : 'Probá con otro producto, categoría o rango de fechas.'}
            </p>
          </div>
        ) : (
          <div className="lotes-lista">
            {cargasVisibles.map((lote) => (
              <article className="lote-card" key={lote.loteId ?? lote.fecha}>
                <div className="lote-card-head">
                  <strong>
                    Lote #{lote.loteId ?? '—'} · {formatFechaCorta(lote.dia)}
                  </strong>
                  <small>{formatHora(lote.fecha)}</small>
                </div>
                <div className="lote-items">
                  {lote.items.map((item, indice) => (
                    <div className="lote-item" key={`${lote.loteId}-${item.productoId}-${indice}`}>
                      <span className="lote-item-producto">{item.producto}</span>
                      <span className="lote-item-cantidad">
                        +{item.cantidad} {unidadProducto(item.productoId)}
                      </span>
                      <span className="lote-item-vencimiento">
                        {item.fechaVencimiento
                          ? `Vence ${formatFechaCorta(item.fechaVencimiento)}`
                          : 'Sin vencimiento'}
                      </span>
                    </div>
                  ))}
                </div>
              </article>
            ))}
          </div>
        )}
        {!cargando && ingresosFiltrados.length > 10 && !verTodasCargas && (
          <BotonMostrarMas onClick={() => setVerTodasCargas(true)} />
        )}
      </section>

      <section className="card movimientos-card" id="bajas-productos">
        <div className="movimientos-card-head">
          <div>
            <h2>Productos dados de baja</h2>
            <small>Se muestran las bajas más recientes</small>
          </div>
          <span className="count-pill">
            {bajasFiltradas.length} {bajasFiltradas.length === 1 ? 'baja' : 'bajas'}
          </span>
        </div>

        {cargando ? (
          <div className="movimientos-lista">
            {Array.from({ length: 2 }).map((_, indice) => (
              <div key={indice} className="movimiento-row skeleton-movimiento" />
            ))}
          </div>
        ) : bajasFiltradas.length === 0 ? (
          <div className="empty-state inline">
            <span className="empty-icon">
              <IconTrash size={26} />
            </span>
            <h3>
              {bajas.length === 0
                ? 'No hay productos dados de baja'
                : 'Ninguna baja coincide con los filtros'}
            </h3>
            <p>
              {bajas.length === 0
                ? 'Usá Dar de baja un producto para registrar bajas por vencimiento, rotura u otro motivo.'
                : 'Probá con otro producto, categoría o rango de fechas.'}
            </p>
          </div>
        ) : (
          <div className="movimientos-lista">
            <div className="movimiento-row movimiento-row-head" aria-hidden="true">
              <span>Fecha y hora</span>
              <span>Producto</span>
              <span>Motivo</span>
              <span className="movimiento-cantidad-head">Stock</span>
            </div>
            {bajasVisibles.map((movimiento) => (
              <FilaMovimiento key={movimiento.id} movimiento={movimiento} />
            ))}
          </div>
        )}
        {!cargando && bajasFiltradas.length > 10 && !verTodasBajas && (
          <BotonMostrarMas onClick={() => setVerTodasBajas(true)} />
        )}
      </section>

      <section className="card movimientos-card" id="historial-movimientos">
        <div className="movimientos-card-head">
          <div>
            <h2>Historial de movimientos</h2>
            <small>Los filtros se aplican a los tres historiales</small>
          </div>
          <span className="count-pill">
            {movimientosFiltrados.length}{' '}
            {movimientosFiltrados.length === 1 ? 'movimiento' : 'movimientos'}
          </span>
        </div>

        {cargando ? (
          <div className="movimientos-lista">
            {Array.from({ length: 4 }).map((_, indice) => (
              <div key={indice} className="movimiento-row skeleton-movimiento" />
            ))}
          </div>
        ) : movimientosFiltrados.length === 0 ? (
          <div className="empty-state inline">
            <span className="empty-icon">
              <IconHistory size={26} />
            </span>
            <h3>No hay movimientos para mostrar</h3>
            <p>
              Probá con otro producto, categoría o rango de fechas.
            </p>
          </div>
        ) : (
          <div className="movimientos-lista">
            <div className="movimiento-row movimiento-row-head" aria-hidden="true">
              <span>Fecha y hora</span>
              <span>Producto</span>
              <span>Motivo</span>
              <span className="movimiento-cantidad-head">Stock</span>
            </div>
            {historialVisible.map((movimiento) => (
              <FilaMovimiento key={movimiento.id} movimiento={movimiento} />
            ))}
          </div>
        )}
        {!cargando && movimientosFiltrados.length > 10 && !verTodoHistorial && (
          <BotonMostrarMas onClick={() => setVerTodoHistorial(true)} />
        )}
      </section>

      {mostrandoIngreso && (
        <IngresoMercaderiaModal
          productos={productos}
          onGuardar={registrarIngreso}
          onCerrar={() => setMostrandoIngreso(false)}
        />
      )}

      {mostrandoBaja && (
        <BajaProductoModal
          productos={productos}
          onGuardar={registrarBaja}
          onCerrar={() => setMostrandoBaja(false)}
        />
      )}
    </div>
  );
}
