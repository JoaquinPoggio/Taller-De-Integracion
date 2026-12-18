import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import Header from "../components/Header.jsx";

export default function Catalogo() {
  const [searchParams] = useSearchParams();
  const busqueda = searchParams.get("buscar") || "";

  const [productos, setProductos] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetch("/api/productos")
      .then((res) => {
        if (!res.ok) {
          throw new Error("Error al obtener los productos.");
        }

        return res.json();
      })
      .then((data) => {
        setProductos(data);
        setCargando(false);
      })
      .catch((error) => {
        setError("No se pudieron cargar los productos.");
        setCargando(false);
      });
  }, []);

  const productosFiltrados = productos.filter((producto) =>
    producto.nombre.toLowerCase().includes(busqueda.toLowerCase())
  );

  return (
    <>
      <Header />

      <main>
        <h1>Catálogo de productos</h1>

        {cargando && <p>Cargando productos...</p>}

        {error && <p>{error}</p>}

        {!cargando && !error && productosFiltrados.length === 0 && (
          <p>
            {busqueda
              ? "No se encontraron productos para tu búsqueda."
              : "No hay productos disponibles."}
          </p>
        )}

        {productosFiltrados.map((producto) => (
          <div key={producto.id}>
            <h2>{producto.nombre}</h2>
          </div>
        ))}
      </main>
    </>
  );
}