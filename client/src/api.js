const BASE = '/api';
const CLAVE_SESION = 'cstore-sesion';

export function leerToken() {
  try {
    const tokenAnterior = localStorage.getItem(CLAVE_SESION);
    if (tokenAnterior) localStorage.removeItem(CLAVE_SESION);
    return sessionStorage.getItem(CLAVE_SESION);
  } catch {
    return null;
  }
}

export function guardarToken(token) {
  try {
    sessionStorage.setItem(CLAVE_SESION, token);
  } catch {}
}

export function limpiarToken() {
  try {
    sessionStorage.removeItem(CLAVE_SESION);
    localStorage.removeItem(CLAVE_SESION);
  } catch {}
}

async function request(path, options = {}, conAuth = true) {
  const headers = { ...(options.headers ?? {}) };
  if (options.body && !headers['Content-Type']) headers['Content-Type'] = 'application/json';
  const token = leerToken();
  if (conAuth && token) headers.Authorization = `Bearer ${token}`;

  let res;
  try {
    res = await fetch(BASE + path, { ...options, headers });
  } catch {
    if (typeof window !== 'undefined') window.dispatchEvent(new Event('api-error'));
    throw new Error('Failed to fetch');
  }

  let data = null;
  try {
    data = await res.json();
  } catch {
    data = null;
  }

  if (res.status === 401 && conAuth && typeof window !== 'undefined') {
    window.dispatchEvent(new Event('sesion-expirada'));
  }
  if (!res.ok) {
    throw new Error(data?.error || `Error ${res.status} al comunicarse con el servidor`);
  }
  return data;
}

export const api = {
  login(usuario, password) {
    return request(
      '/login',
      { method: 'POST', body: JSON.stringify({ usuario, password }) },
      false
    );
  },
  getSesion() {
    return request('/sesion');
  },
  getUsuarios() {
    return request('/usuarios');
  },
  crearUsuario(datos) {
    return request('/usuarios', { method: 'POST', body: JSON.stringify(datos) });
  },
  actualizarUsuario(id, datos) {
    return request(`/usuarios/${id}`, { method: 'PUT', body: JSON.stringify(datos) });
  },
  eliminarUsuario(id) {
    return request(`/usuarios/${id}`, { method: 'DELETE' });
  },
  getProductos({ busqueda = '', categoria = '' } = {}) {
    const params = new URLSearchParams();
    if (busqueda) params.set('busqueda', busqueda);
    if (categoria) params.set('categoria', categoria);
    const qs = params.toString();
    return request(`/productos${qs ? `?${qs}` : ''}`);
  },
  getStockBajo() {
    return request('/productos/stock-bajo');
  },
  getPromociones() {
    return request('/promociones');
  },
  crearPromocion(datos) {
    return request('/promociones', { method: 'POST', body: JSON.stringify(datos) });
  },
  actualizarPromocion(id, datos) {
    return request(`/promociones/${id}`, { method: 'PUT', body: JSON.stringify(datos) });
  },
  cambiarEstadoPromocion(id, activo) {
    return request(`/promociones/${id}/estado`, {
      method: 'PATCH',
      body: JSON.stringify({ activo }),
    });
  },
  getResumenStock() {
    return request('/stock/resumen');
  },
  buscarProductoCodigo(codigo) {
    const params = new URLSearchParams({ codigo });
    return request(`/productos/buscar-codigo?${params.toString()}`);
  },
  crearProducto(producto) {
    return request('/productos', { method: 'POST', body: JSON.stringify(producto) });
  },
  actualizarProducto(id, producto) {
    return request(`/productos/${id}`, { method: 'PUT', body: JSON.stringify(producto) });
  },
  eliminarProducto(id) {
    return request(`/productos/${id}`, { method: 'DELETE' });
  },
  getCategorias() {
    return request('/categorias');
  },
  crearCategoria(nombre) {
    return request('/categorias', { method: 'POST', body: JSON.stringify({ nombre }) });
  },
  actualizarCategoria(id, nombre) {
    return request(`/categorias/${id}`, { method: 'PUT', body: JSON.stringify({ nombre }) });
  },
  eliminarCategoria(id) {
    return request(`/categorias/${id}`, { method: 'DELETE' });
  },
  getProveedores() {
    return request('/proveedores');
  },
  getProveedor(id) {
    return request(`/proveedores/${id}`);
  },
  crearProveedor(datos) {
    return request('/proveedores', { method: 'POST', body: JSON.stringify(datos) });
  },
  actualizarProveedor(id, datos) {
    return request(`/proveedores/${id}`, { method: 'PUT', body: JSON.stringify(datos) });
  },
  guardarPrecioProveedor(id, productoId, precioCompra) {
    return request(`/proveedores/${id}/productos/${productoId}`, {
      method: 'PUT',
      body: JSON.stringify({ precio_compra: precioCompra }),
    });
  },
  getVencimientos() {
    return request('/vencimientos');
  },
  crearVencimiento(datos) {
    return request('/vencimientos', { method: 'POST', body: JSON.stringify(datos) });
  },
  eliminarVencimiento(id) {
    return request(`/vencimientos/${id}`, { method: 'DELETE' });
  },
  getConfigVencimientos() {
    return request('/configuracion/vencimientos');
  },
  guardarConfigVencimientos(datos) {
    return request('/configuracion/vencimientos', {
      method: 'PUT',
      body: JSON.stringify(datos),
    });
  },
  getVentas(periodo, valor) {
    const params = new URLSearchParams({ periodo, valor });
    return request(`/ventas?${params.toString()}`);
  },
  getClientes() {
    return request('/clientes');
  },
  getCliente(id) {
    return request(`/clientes/${id}`);
  },
  pagarDeuda(clienteId, ventaId, monto) {
    return request(`/clientes/${clienteId}/pagos`, {
      method: 'POST',
      body: JSON.stringify({ ventaId, monto }),
    });
  },
  crearVenta(metodoPago, items, opciones = {}) {
    return request('/ventas', {
      method: 'POST',
      body: JSON.stringify({ metodoPago, items, ...opciones }),
    });
  },
  actualizarVenta(id, metodoPago, items, opciones = {}) {
    return request(`/ventas/${id}`, {
      method: 'PUT',
      body: JSON.stringify({ metodoPago, items, ...opciones }),
    });
  },
  getMovimientosStock(productoId) {
    const params = new URLSearchParams();
    if (productoId) params.set('productoId', productoId);
    const qs = params.toString();
    return request(`/movimientos-stock${qs ? `?${qs}` : ''}`);
  },
  registrarIngresoMercaderia(items) {
    return request('/movimientos-stock/ingreso', {
      method: 'POST',
      body: JSON.stringify({ items }),
    });
  },
  darBajaProducto(datos) {
    return request('/movimientos-stock/baja', {
      method: 'POST',
      body: JSON.stringify(datos),
    });
  },
  getCaja() {
    return request('/caja');
  },
  getTurnos() {
    return request('/turnos');
  },
  abrirCaja(montoApertura) {
    return request('/caja/abrir', {
      method: 'POST',
      body: JSON.stringify({ montoApertura }),
    });
  },
  retirarCaja(monto, motivo) {
    return request('/caja/retirar', {
      method: 'POST',
      body: JSON.stringify({ monto, motivo }),
    });
  },
  cerrarCaja(montoCierre) {
    return request('/caja/cerrar', {
      method: 'POST',
      body: JSON.stringify({ montoCierre }),
    });
  },
  async descargarBase() {
    const token = leerToken();
    const headers = token ? { Authorization: `Bearer ${token}` } : {};
    let res;
    try {
      res = await fetch(`${BASE}/exportar`, { headers });
    } catch {
      if (typeof window !== 'undefined') window.dispatchEvent(new Event('api-error'));
      throw new Error('Failed to fetch');
    }
    if (res.status === 401 && typeof window !== 'undefined') {
      window.dispatchEvent(new Event('sesion-expirada'));
    }
    if (!res.ok) {
      let data = null;
      try {
        data = await res.json();
      } catch {}
      throw new Error(data?.error || `Error ${res.status} al descargar la base`);
    }

    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const nombre = res.headers.get('content-disposition')?.match(/filename="?([^";]+)"?/i)?.[1] ?? 'almacen.db';
    const enlace = document.createElement('a');
    enlace.href = url;
    enlace.download = nombre;
    document.body.appendChild(enlace);
    enlace.click();
    enlace.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  },
};
