import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import Header from "../components/Header.jsx";
import "./Catalogo.css";

const FILTROS_INICIALES = {
  animal: "",
  tamano: "",
  etapaVida: "",
  pesoMin: "",
  pesoMax: "",
  categoriaId: "",
  marcaId: "",
  precioMin: "",
  precioMax: "",
  ordenPrecio: "",
};

const formatearPrecio = (precio) =>
  Number(precio).toLocaleString("es-AR", {
    style: "currency",
    currency: "ARS",
    maximumFractionDigits: 0,
  });

export default function Catalogo() {
  const [searchParams] = useSearchParams();
  const busqueda = searchParams.get("buscar") || "";

  const [productos, setProductos] = useState([]);
  const [opciones, setOpciones] = useState([]);
  const [filtros, setFiltros] = useState(FILTROS_INICIALES);
  const [filtrosAplicados, setFiltrosAplicados] = useState(FILTROS_INICIALES);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState(null);
  const [errorFiltros, setErrorFiltros] = useState("");

  // Carga inicial para obtener los productos y las opciones de filtros.
  useEffect(() => {
    fetch("/api/productos")
      .then((res) => {
        if (!res.ok) throw new Error("Error al obtener los productos.");
        return res.json();
      })
      .then((data) => {
        setOpciones(data);
      })
      .catch(() => {
        setError("No se pudieron cargar los productos.");
      });
  }, []);

  // Consulta al backend cada vez que se aplican filtros.
  useEffect(() => {
    const parametros = new URLSearchParams();

    Object.entries(filtrosAplicados).forEach(([campo, valor]) => {
      if (valor !== "") parametros.set(campo, valor);
    });

    if (busqueda.trim() !== "") {
      parametros.set("buscar", busqueda.trim());
    }

    setCargando(true);
    setError(null);

    fetch(`/api/productos?${parametros.toString()}`)
      .then((res) => {
        if (!res.ok) throw new Error("No se pudieron aplicar los filtros.");
        return res.json();
      })
      .then((data) => {
        setProductos(data);
        setCargando(false);
      })
      .catch(() => {
        setError("No se pudieron cargar los productos.");
        setCargando(false);
      });
  }, [filtrosAplicados, busqueda]);

  const actualizarFiltro = (campo, valor) => {
  setFiltros((anterior) => ({
    ...anterior,
    [campo]: valor,
  }));

    setErrorFiltros("");
  };

  const aplicarFiltros = (evento) => {
  evento.preventDefault();

  // Validar rango de precios.
  if (
    filtros.precioMin !== "" &&
    filtros.precioMax !== "" &&
    Number(filtros.precioMin) > Number(filtros.precioMax)
  ) {
    setErrorFiltros(
      "El precio mínimo no puede ser mayor que el precio máximo."
    );
    return;
  }

  // Validar rango de peso.
  if (
    filtros.pesoMin !== "" &&
    filtros.pesoMax !== "" &&
    Number(filtros.pesoMin) > Number(filtros.pesoMax)
  ) {
    setErrorFiltros(
      "El peso mínimo no puede ser mayor que el peso máximo."
    );
    return;
  }

  setErrorFiltros("");
  setFiltrosAplicados({ ...filtros });
};

  const limpiarFiltros = () => {
  setFiltros(FILTROS_INICIALES);
  setFiltrosAplicados(FILTROS_INICIALES);
  setErrorFiltros("");
  };

  const categorias = [
    ...new Map(
      opciones
        .filter((producto) => producto.categoria)
        .map((producto) => [
          producto.categoria.id,
          producto.categoria,
        ]),
    ).values(),
  ];

  const marcas = [
    ...new Map(
      opciones
        .filter((producto) => producto.marca)
        .map((producto) => [producto.marca.id, producto.marca]),
    ).values(),
  ];

  const productosFiltrados = productos;

  return (
    <>
      <Header />

      <main className="catalogo">
        <h1>Catálogo de productos</h1>
        <p className="catalogo-subtitulo">
          Encontrá los productos ideales para tu mascota.
        </p>

        <div className="catalogo-contenido">
          <aside className="panel-filtros">
            <div className="panel-filtros-cabecera">
              <h2>Filtros</h2>
              <button
                type="button"
                className="boton-limpiar"
                onClick={limpiarFiltros}
              >
                Limpiar filtros
              </button>
            </div>

            <form onSubmit={aplicarFiltros}>
              <section className="grupo-filtro">
                <h3>Tipo de animal</h3>

                {[
                  ["PERRO", "Perro"],
                  ["GATO", "Gato"],
                  ["AVE", "Ave"],
                ].map(([valor, texto]) => (
                  <label className="opcion-filtro" key={valor}>
                    <input
                      type="radio"
                      name="animal"
                      checked={filtros.animal === valor}
                      onChange={() => actualizarFiltro("animal", valor)}
                    />
                    {texto}
                  </label>
                ))}
                <label className="opcion-filtro">
                  <input
                    type="radio"
                    name="animal"
                    checked={filtros.animal === ""}
                    onChange={() => actualizarFiltro("animal", "")}
                  />
                  Todos
                </label>
              </section>

              <section className="grupo-filtro">
                <h3>Tamaño</h3>
                <select
                  className="campo-filtro"
                  value={filtros.tamano}
                  onChange={(e) => actualizarFiltro("tamano", e.target.value)}
                >
                  <option value="">Todos los tamaños</option>
                  <option value="PEQUENO">Pequeño</option>
                  <option value="MEDIANO">Mediano</option>
                  <option value="GRANDE">Grande</option>
                </select>
              </section>

              <section className="grupo-filtro">
                <h3>Edad</h3>
                <select
                  className="campo-filtro"
                  value={filtros.etapaVida}
                  onChange={(e) =>
                    actualizarFiltro("etapaVida", e.target.value)
                  }
                >
                  <option value="">Todas las edades</option>
                  <option value="CACHORRO">Cachorro</option>
                  <option value="ADULTO">Adulto</option>
                </select>
              </section>

              <section className="grupo-filtro">
                <h3>Categoría</h3>
                <select
                  className="campo-filtro"
                  value={filtros.categoriaId}
                  onChange={(e) =>
                    actualizarFiltro("categoriaId", e.target.value)
                  }
                >
                  <option value="">Todas las categorías</option>
                  {categorias.map((categoria) => (
                    <option key={categoria.id} value={categoria.id}>
                      {categoria.nombre}
                    </option>
                  ))}
                </select>
              </section>

              <section className="grupo-filtro">
                <h3>Marca</h3>
                <select
                  className="campo-filtro"
                  value={filtros.marcaId}
                  onChange={(e) =>
                    actualizarFiltro("marcaId", e.target.value)
                  }
                >
                  <option value="">Todas las marcas</option>
                  {marcas.map((marca) => (
                    <option key={marca.id} value={marca.id}>
                      {marca.nombre}
                    </option>
                  ))}
                </select>
              </section>

              <section className="grupo-filtro">
                <h3>Peso (gramos)</h3>
                <div className="rango-filtro">
                  <label className="campo-filtro">
                    Desde
                    <input
                      type="number"
                      min="0"
                      value={filtros.pesoMin}
                      onChange={(e) =>
                        actualizarFiltro("pesoMin", e.target.value)
                      }
                    />
                  </label>
                  <label className="campo-filtro">
                    Hasta
                    <input
                      type="number"
                      min="0"
                      value={filtros.pesoMax}
                      onChange={(e) =>
                        actualizarFiltro("pesoMax", e.target.value)
                      }
                    />
                  </label>
                </div>
              </section>

              <section className="grupo-filtro">
                <h3>Precio</h3>
                <div className="rango-filtro">
                  <label className="campo-filtro">
                    Desde
                    <input
                      type="number"
                      min="0"
                      value={filtros.precioMin}
                      onChange={(e) =>
                        actualizarFiltro("precioMin", e.target.value)
                      }
                    />
                  </label>
                  <label className="campo-filtro">
                    Hasta
                    <input
                      type="number"
                      min="0"
                      value={filtros.precioMax}
                      onChange={(e) =>
                        actualizarFiltro("precioMax", e.target.value)
                      }
                    />
                  </label>
                </div>
              </section>

             {errorFiltros && (
            <p className="catalogo-error" role="alert">
              {errorFiltros}
            </p>
          )}

          <button type="submit" className="boton-principal">
            Aplicar filtros
          </button>
            </form>
          </aside>

          <section className="catalogo-resultados">
            <div className="catalogo-barra">
              <p>
                <strong>{productosFiltrados.length}</strong> productos
                encontrados
              </p>

              <label className="orden-filtro">
                Ordenar por:
                <select
                  value={filtros.ordenPrecio}
                  onChange={(e) => {
                    const orden = e.target.value;

                    setFiltros((anterior) => ({
                      ...anterior,
                      ordenPrecio: orden,
                    }));

                    setFiltrosAplicados((anterior) => ({
                      ...anterior,
                      ordenPrecio: orden,
                    }));
                  }}
                >
                  <option value="">Relevancia</option>
                  <option value="asc">Menor precio</option>
                  <option value="desc">Mayor precio</option>
                </select>
              </label>
            </div>

            {cargando && (
              <p className="catalogo-cargando">Cargando productos...</p>
            )}

            {error && <p className="catalogo-error">{error}</p>}

            {!cargando && !error && productosFiltrados.length === 0 && (
              <p className="catalogo-vacio">
                No se encontraron productos. Probá modificar o limpiar los
                filtros.
              </p>
            )}

            {!cargando && !error && (
              <div className="productos-lista">
                {productosFiltrados.map((producto) => (
                  <article className="producto-tarjeta" key={producto.id}>
                    <div className="producto-imagen">
                      {producto.imagenes?.length > 0 ? (
                        <img
                          src={
                            producto.imagenes.find((imagen) => imagen.esPrincipal)
                              ?.url || producto.imagenes[0].url
                          }
                          alt={producto.nombre}
                        />
                      ) : (
                        <span>Imagen no disponible</span>
                      )}
                    </div>

                    <div className="producto-informacion">
                      <h2>{producto.nombre}</h2>
                      <p className="producto-precio">
                        {formatearPrecio(producto.precio)}
                      </p>
                      <p className="producto-detalle">
                        {producto.categoria?.nombre || "Sin categoría"}
                        {producto.animal && ` · ${producto.animal}`}
                      </p>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>
        </div>
      </main>
    </>
  );
}
