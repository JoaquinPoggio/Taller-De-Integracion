
import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import Header from "../components/Header.jsx";

export default function CrearCombo() {
  const location = useLocation();
  const navigate = useNavigate();

  const modoEdicion = location.state?.modoEdicion === true;
  const oferta = location.state?.oferta;

  const idsSeleccionados =
    location.state?.productosSeleccionados || [];

  const [productos, setProductos] = useState([]);
  const [productosDisponibles, setProductosDisponibles] = useState([]);
  const [productoAAgregar, setProductoAAgregar] = useState("");

  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState("");

  const [nombre, setNombre] = useState("");
  const [precioFinal, setPrecioFinal] = useState("");

  const [guardando, setGuardando] = useState(false);

  useEffect(() => {
    async function cargarDatos() {
      try {
        if (modoEdicion && !oferta?.id) {
          throw new Error("No se encontró el combo que querés editar.");
        }

        if (!modoEdicion && idsSeleccionados.length === 0) {
          navigate("/admin/promociones", { replace: true });
          return;
        }

        const respuestaProductos = await fetch("/api/productos", {
          credentials: "include",
        });

        if (!respuestaProductos.ok) {
          throw new Error("No se pudieron obtener los productos.");
        }

        const todosLosProductos = await respuestaProductos.json();

        setProductosDisponibles(
          todosLosProductos.filter((producto) => !producto.esKit)
        );

        if (modoEdicion) {
          const respuestaCombo = await fetch(
            `/api/productos/combos/${oferta.id}`,
            { credentials: "include" }
          );

          const combo = await respuestaCombo.json();

          if (!respuestaCombo.ok) {
            throw new Error(
              combo.error || "No se pudo obtener el combo."
            );
          }

          setNombre(combo.nombre);
          setPrecioFinal(String(combo.precio));

          setProductos(
            combo.componentesKit.map(
              (componente) => componente.producto
            )
          );
        } else {
          const seleccionados = todosLosProductos.filter(
            (producto) => idsSeleccionados.includes(producto.id)
          );

          setProductos(seleccionados);
        }
      } catch (error) {
        setError(error.message);
      } finally {
        setCargando(false);
      }
    }

    cargarDatos();
  }, []);

  function eliminarProducto(id) {
    setProductos((actuales) =>
      actuales.filter((producto) => producto.id !== id)
    );
  }

  function agregarProducto() {
    const producto = productosDisponibles.find(
      (producto) => producto.id === Number(productoAAgregar)
    );

    if (!producto) return;

    setProductos((actuales) => [...actuales, producto]);
    setProductoAAgregar("");
  }

  function formatoPrecio(precio) {
    return Number(precio).toLocaleString("es-AR", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
  }

  const totalOriginal = productos.reduce(
    (total, producto) => total + Number(producto.precio),
    0
  );

  // Los productos generales no se tienen en cuenta
  // para determinar el animal destinatario.
  const animales = [
    ...new Set(
      productos
        .map((producto) => producto.animal)
        .filter((animal) => animal !== null)
    ),
  ];

  const animalCombo =
    animales.length === 1 ? animales[0] : null;

  const nombresAnimales = {
    PERRO: "Perro",
    GATO: "Gato",
    AVE: "Ave",
  };

  const ahorro = totalOriginal - Number(precioFinal);

  const precioValido =
    precioFinal !== "" &&
    Number(precioFinal) > 0 &&
    Number(precioFinal) < totalOriginal;

  const puedeGuardar =
    nombre.trim() !== "" &&
    productos.length > 0 &&
    precioValido;

  const productosParaAgregar = productosDisponibles.filter(
    (producto) =>
      !productos.some(
        (seleccionado) => seleccionado.id === producto.id
      )
  );

  async function guardarCombo() {
    setGuardando(true);
    setError("");

    try {
      const respuesta = await fetch(
        modoEdicion
          ? `/api/productos/combos/${oferta.id}`
          : "/api/productos/combos",
        {
          method: modoEdicion ? "PUT" : "POST",
          headers: {
            "Content-Type": "application/json",
          },
          credentials: "include",
          body: JSON.stringify({
            nombre,
            precioFinal: Number(precioFinal),
            productosIds: productos.map((producto) => producto.id),
          }),
        }
      );

      const data = await respuesta.json();

      if (!respuesta.ok) {
        throw new Error(
          data.error || "No se pudo guardar el combo."
        );
      }

      navigate("/admin/promociones", {
        state: {
          mensaje: modoEdicion
            ? "Combo actualizado correctamente."
            : "Combo creado correctamente.",
        },
      });
    } catch (error) {
      setError(error.message);
    } finally {
      setGuardando(false);
    }
  }

  return (
    <>
      <Header />

      <main>
        <h1>{modoEdicion ? "Editar combo" : "Crear combo"}</h1>

        {cargando && <p>Cargando datos...</p>}
        {error && <p>{error}</p>}

        {!cargando && !error && (
          <>
            <section>
              <h2>Productos seleccionados</h2>

              {productos.length === 0 && (
                <p>No hay productos seleccionados.</p>
              )}

              {productos.map((producto) => (
                <div key={producto.id}>
                  <span>{producto.nombre}</span>
                  <span>{producto.categoria.nombre}</span>
                  <span>
                    ${formatoPrecio(producto.precio)}
                  </span>

                  <span>
                    {producto.animal
                      ? nombresAnimales[producto.animal]
                      : "General"}
                  </span>

                  <button
                    type="button"
                    onClick={() => eliminarProducto(producto.id)}
                  >
                    Eliminar
                  </button>
                </div>
              ))}

              {modoEdicion && (
                <div>
                  <label>
                    Agregar producto:
                    <select
                      value={productoAAgregar}
                      onChange={(e) =>
                        setProductoAAgregar(e.target.value)
                      }
                    >
                      <option value="">Seleccioná un producto</option>

                      {productosParaAgregar.map((producto) => (
                        <option
                          key={producto.id}
                          value={producto.id}
                        >
                          {producto.nombre}
                        </option>
                      ))}
                    </select>
                  </label>

                  <button
                    type="button"
                    onClick={agregarProducto}
                    disabled={!productoAAgregar}
                  >
                    Agregar
                  </button>
                </div>
              )}

              <p>
                Total de los productos: $
                {formatoPrecio(totalOriginal)}
              </p>
            </section>

            <section>
              <h2>Datos del combo</h2>

              <label>
                Nombre:
                <input
                  type="text"
                  value={nombre}
                  onChange={(e) => setNombre(e.target.value)}
                />
              </label>

              <p>
                Animal destinatario:{" "}
                {animalCombo
                  ? nombresAnimales[animalCombo]
                  : "General"}
              </p>

              <label>
                Precio final:
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={precioFinal}
                  onChange={(e) => setPrecioFinal(e.target.value)}
                />
              </label>

              <p>
                Ahorro del cliente:{" "}
                {precioValido
                  ? `$${formatoPrecio(ahorro)}`
                  : "Ingresá un precio menor al total original"}
              </p>
            </section>

            <button
              type="button"
              onClick={() => navigate("/admin/promociones")}
            >
              Cancelar
            </button>

            <button
              type="button"
              onClick={guardarCombo}
              disabled={!puedeGuardar || guardando}
            >
              {guardando
                ? "Guardando..."
                : modoEdicion
                  ? "Guardar cambios"
                  : "Crear combo"}
            </button>
          </>
        )}
      </main>
    </>
  );
}
