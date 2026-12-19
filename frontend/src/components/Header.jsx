import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { IconoCarrito, IconoChat, IconoLupa, IconoUsuario } from "./Iconos.jsx";
import "./Header.css";

export default function Header() {
  const navigate = useNavigate();

  const [busqueda, setBusqueda] = useState("");
  const [productos, setProductos] = useState([]);

  useEffect(() => {
    fetch("/api/productos")
      .then((res) => res.json())
      .then((data) => setProductos(data))
      .catch((error) => console.error("Error al cargar productos:", error));
  }, []);

  const sugerencias = productos
    .filter((producto) =>
      producto.nombre.toLowerCase().includes(busqueda.toLowerCase()),
    )
    .slice(0, 5);

  // Ejecuta la búsqueda al presionar Enter o enviar el formulario.
  const buscarProductos = (e) => {
    e.preventDefault();

    if (busqueda.trim() === "") {
      return;
    }

    navigate(`/productos?buscar=${encodeURIComponent(busqueda.trim())}`);
    setBusqueda("");
  };

  return (
    <header className="tienda-header">
      <nav className="tienda-header__interior" aria-label="Principal">
        <Link to="/principal" className="tienda-header__logo">
          <img src="/Logo%20para%20header.png" alt="PetMarket Club" />
        </Link>

        <div className="tienda-header__enlaces">
          <Link to="/principal">Inicio</Link>
          <Link to="/productos">Productos</Link>
          {/* Todavía no existe la pantalla de promociones */}
          <span>Promociones</span>
        </div>

        <div className="tienda-header__buscador">
          <form onSubmit={buscarProductos}>
            <IconoLupa className="tienda-header__lupa" />
            <input
              type="text"
              placeholder="Buscar productos..."
              aria-label="Buscar productos"
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
            />
          </form>

          {busqueda.trim() !== "" && sugerencias.length > 0 && (
            <ul className="tienda-header__sugerencias">
              {sugerencias.map((producto) => (
                <li key={producto.id}>
                  <button
                    type="button"
                    onClick={() => {
                      navigate(
                        `/productos?buscar=${encodeURIComponent(producto.nombre)}`,
                      );
                      setBusqueda("");
                    }}
                  >
                    {producto.nombre}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="tienda-header__iconos">
          {/* Contacto por WhatsApp: todavía sin función */}
          <span className="tienda-header__icono" title="Próximamente">
            <IconoChat />
          </span>
          <Link
            to="/carrito"
            className="tienda-header__icono"
            aria-label="Mi carrito"
          >
            <IconoCarrito />
          </Link>
          <Link
            to="/perfil"
            className="tienda-header__icono"
            aria-label="Mi perfil"
          >
            <IconoUsuario />
          </Link>
        </div>
      </nav>
    </header>
  );
}
