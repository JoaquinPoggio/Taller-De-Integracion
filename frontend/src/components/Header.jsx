import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";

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
    <header>
      <nav>
        <Link to="/principal">PetMarket Club</Link>

        <Link to="/productos">Catálogo</Link>

        <Link to="/perfil">Mi perfil</Link>

        <Link to="/carrito">Mi carrito</Link>

        <div>
          <form onSubmit={buscarProductos}>
            <input
              type="text"
              placeholder="Buscar productos..."
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
            />
          </form>

          {busqueda.trim() !== "" && sugerencias.length > 0 && (
            <ul>
              {sugerencias.map((producto) => (
                <li key={producto.id}>
                  <button
                    type="button"
                    onClick={() => {
                      navigate(
                        `/productos?buscar=${encodeURIComponent(producto.nombre)}`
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
      </nav>
    </header>
  );
}