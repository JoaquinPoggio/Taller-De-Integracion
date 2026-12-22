
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import Header from "../components/Header.jsx";

export default function Promociones() {
  const navigate = useNavigate();

  const [productos, setProductos] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState("");
  const [busqueda, setBusqueda] = useState("");
  const [categoriaId, setCategoriaId] = useState("");
  const [seleccionados, setSeleccionados] = useState([]);

  useEffect(() => {
    fetch("/api/productos")
      .then((res) => {
        if (!res.ok) {
          throw new Error("Error al obtener los productos.");
        }
        return res.json();
      })
      .then((data) => setProductos(data))
      .catch(() => setError("No se pudieron cargar los productos."))
      .finally(() => setCargando(false));
  }, []);

  const categorias = [
    ...new Map(
      productos.map((producto) => [
        producto.categoria.id,
        producto.categoria,
      ])
    ).values(),
  ];

  const productosFiltrados = productos.filter((producto) => {
    const coincideNombre = producto.nombre
      .toLowerCase()
      .includes(busqueda.toLowerCase());

    const coincideCategoria =
      !categoriaId || producto.categoriaId === Number(categoriaId);

    return coincideNombre && coincideCategoria;
  });

  function cambiarSeleccion(id) {
    setSeleccionados((actuales) =>
      actuales.includes(id)
        ? actuales.filter((productoId) => productoId !== id)
        : [...actuales, id]
    );
  }

  function irACrear(tipo) {
    navigate(`/admin/promociones/${tipo}`, {
      state: { productosSeleccionados: seleccionados },
    });
  }

  return (
    <>
      <Header />

      <main>
        <h1>Promociones</h1>

        <section>
          <input
            type="search"
            placeholder="Nombre del producto"
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
          />

          <select
            value={categoriaId}
            onChange={(e) => setCategoriaId(e.target.value)}
          >
            <option value="">Todas las categorías</option>
            {categorias.map((categoria) => (
              <option key={categoria.id} value={categoria.id}>
                {categoria.nombre}
              </option>
            ))}
          </select>
        </section>

        <h2>Seleccionar productos</h2>

        {cargando && <p>Cargando productos...</p>}
        {error && <p>{error}</p>}

        {!cargando && !error && productosFiltrados.length === 0 && (
          <p>No se encontraron productos.</p>
        )}

        {productosFiltrados.map((producto) => (
          <div key={producto.id}>
            <span>{producto.nombre}</span>
            <span>{producto.categoria.nombre}</span>
            <span>${Number(producto.precio).toLocaleString("es-AR")}</span>
            <span>{producto.etiqueta?.nombre || "Sin etiquetas"}</span>

            <input
              type="checkbox"
              checked={seleccionados.includes(producto.id)}
              onChange={() => cambiarSeleccion(producto.id)}
            />
          </div>
        ))}

        <p>Productos seleccionados: {seleccionados.length}</p>

        <section>
          <h2>Crear</h2>

          <button
            disabled={seleccionados.length === 0}
            onClick={() => irACrear("crear")}
          >
            Promoción
          </button>

          <button
            disabled={seleccionados.length === 0}
            onClick={() => irACrear("combos")}
          >
            Combo
          </button>

          <button onClick={() => irACrear("cupones")}>
            Cupón
          </button>
        </section>
      </main>
    </>
  );
}
