
import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import "./Header.css";

export default function Header() {
  const navigate = useNavigate();

  const [busqueda, setBusqueda] = useState("");
  const [productos, setProductos] = useState([]);

  useEffect(() => {
    fetch("/api/productos")
      .then((res) => res.json())
      .then((data) => setProductos(data))
      .catch((error) =>
        console.error("Error al cargar productos:", error)
      );
  }, []);

  const sugerencias = productos
    .filter((producto) =>
      producto.nombre.toLowerCase().includes(busqueda.toLowerCase())
    )
    .slice(0, 5);

  const buscarProductos = (e) => {
    e.preventDefault();

    if (busqueda.trim() === "") {
      navigate("/productos");
      setBusqueda("");
      return;
    }

    navigate(`/productos?buscar=${encodeURIComponent(busqueda.trim())}`);
    setBusqueda("");
  };

  const seleccionarProducto = (nombre) => {
    navigate(`/productos?buscar=${encodeURIComponent(nombre)}`);
    setBusqueda("");
  };

  return (
    <header className="header">
      <nav className="header-nav">
        <Link to="/principal" className="header-logo">
          PetMarket Club
        </Link>

        <div className="header-links">
          <Link to="/productos">Catálogo</Link>
          <Link to="/perfil">Mi perfil</Link>
          <Link to="/carrito">Mi carrito</Link>
        </div>

        <div className="header-busqueda">
          <form onSubmit={buscarProductos}>
            <input
              type="text"
              placeholder="Buscar productos..."
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
              aria-label="Buscar productos"
            />
          </form>

          {busqueda.trim() !== "" && sugerencias.length > 0 && (
            <ul className="header-sugerencias">
              {sugerencias.map((producto) => (
                <li key={producto.id}>
                  <button
                    type="button"
                    onClick={() => seleccionarProducto(producto.nombre)}
                  >
                    {producto.nombre}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </nav>
    </header>
  );
}
