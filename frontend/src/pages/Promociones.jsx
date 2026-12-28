
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import Header from "../components/Header.jsx";

export default function Promociones() {
  const navigate = useNavigate();

  const [productos, setProductos] = useState([]);
  const [ofertas, setOfertas] = useState([]);

  const [cargando, setCargando] = useState(true);
  const [cargandoOfertas, setCargandoOfertas] = useState(true);

  const [error, setError] = useState("");
  const [errorOfertas, setErrorOfertas] = useState("");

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

  useEffect(() => {
    fetch("/api/admin/promociones", {
      credentials: "include",
    })
      .then((res) => {
        if (!res.ok) {
          throw new Error("Error al obtener las ofertas vigentes.");
        }
        return res.json();
      })
      .then((data) => setOfertas(data))
      .catch(() =>
        setErrorOfertas("No se pudieron cargar las ofertas vigentes.")
      )
      .finally(() => setCargandoOfertas(false));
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

  function formatearFecha(fecha) {
    if (!fecha) return "-";

    return new Date(fecha).toLocaleDateString("es-AR");
  }

  async function eliminarOferta(oferta) {
  const confirmar = window.confirm(
    `¿Estás seguro de que querés eliminar "${oferta.nombre}"?`
  );

  if (!confirmar) return;

  const rutas = {
    Promoción: `/api/admin/promociones/${oferta.id}`,
    Combo: `/api/productos/combos/${oferta.id}`,
    Cupón: `/api/admin/cupones/${oferta.id}`,
  };

  try {
    const respuesta = await fetch(rutas[oferta.tipo], {
      method: "DELETE",
      credentials: "include",
    });

    const data = await respuesta.json();

    if (!respuesta.ok) {
      throw new Error(data.error || "No se pudo eliminar la oferta.");
    }

    setOfertas((actuales) =>
      actuales.filter(
        (actual) =>
          !(actual.id === oferta.id && actual.tipo === oferta.tipo)
      )
    );
  } catch (error) {
    window.alert(error.message);
  }
}


function editarOferta(oferta) {
  if (oferta.tipo === "Combo") {
    navigate("/admin/promociones/combos", {
      state: {
        modoEdicion: true,
        oferta,
      },
    });
    return;
  }

  if (oferta.tipo === "Cupón") {
    navigate("/admin/promociones/cupones", {
      state: {
        modoEdicion: true,
        oferta,
      },
    });
    return;
  }

  navigate("/admin/promociones/crear", {
    state: {
      modoEdicion: true,
      oferta,
    },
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

        <section>
          <h2>Promociones vigentes y programadas</h2>

          {cargandoOfertas && <p>Cargando ofertas vigentes...</p>}

          {errorOfertas && <p>{errorOfertas}</p>}

          {!cargandoOfertas &&
            !errorOfertas &&
            ofertas.length === 0 && (
              <p>No hay ofertas vigentes ni programadas.</p>
            )}

          {!cargandoOfertas && !errorOfertas && ofertas.length > 0 && (
            <table>
              <thead>
                <tr>
                  <th>Promoción</th>
                  <th>Imagen</th>
                  <th>Tipo</th>
                  <th>Estado</th>
                  <th>Finalización</th>
                  <th>Acción</th>
                </tr>
              </thead>
            <tbody>
              {ofertas.map((oferta) => (
                <tr key={`${oferta.tipo}-${oferta.id}`}>
                  <td>{oferta.nombre}</td>

                  <td>
                    {oferta.imagenUrl ? (
                      <img
                        src={oferta.imagenUrl}
                        alt={oferta.nombre}
                        width="60"
                        height="60"
                        style={{ objectFit: "contain" }}
                      />
                    ) : (
                      <span>
                        {oferta.tipo === "Cupón" ? "🎟️" : "📦"}
                      </span>
                    )}
                  </td>

                  <td>{oferta.tipo}</td>
                  <td>{oferta.estado || "-"}</td>
                  <td>{formatearFecha(oferta.fechaFin)}</td>
                  <td>
                      <button onClick={() => editarOferta(oferta)}>
                        Editar
                      </button>

                    <button onClick={() => eliminarOferta(oferta)}>
                      Eliminar
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
            </table>
          )}
        </section>
      </main>
    </>
  );
}
