import { useEffect, useState } from "react";
import Header from "../components/Header.jsx";

export default function Catalogo() {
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

  return (
  <>
    <Header />
    <main>
      <h1>Catálogo de productos</h1>
      {cargando && <p>Cargando productos...</p>}

      {error && <p>{error}</p>}

      {!cargando && !error && productos.length === 0 && (
        <p>No hay productos disponibles.</p>
    )}

      {productos.map((producto) => (
        <div key={producto.id}>
        <h2>{producto.nombre}</h2>
    </div>
))}
    </main>
    </>
  );
}