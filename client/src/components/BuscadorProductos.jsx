import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

export default function BuscadorProductos({
  id,
  productos,
  value,
  onChange,
  disabled = false,
  placeholder = 'Buscar producto...',
}) {
  const seleccionado = productos.find((item) => item.id === Number(value));
  const [texto, setTexto] = useState(seleccionado?.nombre ?? '');
  const [abierto, setAbierto] = useState(false);
  const [posicion, setPosicion] = useState({ top: 0, left: 0, width: 0, arriba: false });
  const contenedor = useRef(null);
  const input = useRef(null);
  const lista = useRef(null);

  function actualizarPosicion() {
    const rect = input.current?.getBoundingClientRect();
    if (!rect) return;
    const espacioAbajo = window.innerHeight - rect.bottom;
    const arriba = espacioAbajo < 240 && rect.top > espacioAbajo;
    setPosicion({
      top: arriba ? rect.top - 6 : rect.bottom + 6,
      left: rect.left,
      width: rect.width,
      arriba,
    });
  }

  useEffect(() => {
    function cerrarFuera(evento) {
      if (contenedor.current?.contains(evento.target)) return;
      if (lista.current?.contains(evento.target)) return;
      setAbierto(false);
    }
    document.addEventListener('mousedown', cerrarFuera);
    return () => document.removeEventListener('mousedown', cerrarFuera);
  }, []);

  useEffect(() => {
    if (!abierto) return undefined;
    actualizarPosicion();
    window.addEventListener('resize', actualizarPosicion);
    window.addEventListener('scroll', actualizarPosicion, true);
    return () => {
      window.removeEventListener('resize', actualizarPosicion);
      window.removeEventListener('scroll', actualizarPosicion, true);
    };
  }, [abierto]);

  const coincidencias = useMemo(() => {
    const busqueda = texto.trim().toLocaleLowerCase('es');
    return productos.filter((producto) =>
      producto.nombre.toLocaleLowerCase('es').includes(busqueda)
    );
  }, [productos, texto]);

  function elegir(producto) {
    setTexto(producto.nombre);
    onChange(String(producto.id));
    setAbierto(false);
  }

  function handleKeyDown(evento) {
    if (evento.key === 'Escape') setAbierto(false);
    if (evento.key === 'Enter' && abierto && coincidencias.length) {
      evento.preventDefault();
      elegir(coincidencias[0]);
    }
  }

  return (
    <div className="product-search" ref={contenedor}>
      <input
        id={id}
        ref={input}
        type="text"
        autoComplete="off"
        value={texto}
        placeholder={placeholder}
        disabled={disabled}
        onFocus={() => setAbierto(true)}
        onChange={(evento) => {
          setTexto(evento.target.value);
          onChange('');
          setAbierto(true);
        }}
        onKeyDown={handleKeyDown}
      />
      {abierto &&
        createPortal(
          <div
            className="product-search-list"
            ref={lista}
            role="listbox"
            style={{
              top: posicion.top,
              left: posicion.left,
              width: posicion.width,
              transform: posicion.arriba ? 'translateY(-100%)' : undefined,
            }}
          >
            {coincidencias.length ? (
              coincidencias.map((producto) => (
                <button
                  key={producto.id}
                  type="button"
                  role="option"
                  aria-selected={Number(value) === producto.id}
                  className={Number(value) === producto.id ? 'seleccionado' : ''}
                  onClick={() => elegir(producto)}
                >
                  {producto.nombre}
                </button>
              ))
            ) : (
              <span className="product-search-empty">Sin coincidencias</span>
            )}
          </div>,
          document.body
        )}
    </div>
  );
}
