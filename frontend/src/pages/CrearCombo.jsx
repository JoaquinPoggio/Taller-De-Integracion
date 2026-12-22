
import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import Header from "../components/Header.jsx";

export default function CrearCombo() {
  const location = useLocation();
  const navigate = useNavigate();

  const idsSeleccionados =
    location.state?.productosSeleccionados || [];

  const [productos, setProductos] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState("");

  const [nombre, setNombre] = useState("");
  const [precioFinal, setPrecioFinal] = useState("");

  const [guardando, setGuardando] = useState(false);

  useEffect(() => {
    if (idsSeleccionados.length === 0) {
      navigate("/admin/promociones", { replace: true });
      return;
    }

    fetch("/api/productos")
      .then((res) => {
        if (!res.ok) {
          throw new Error("Error al obtener los productos.");
        }

        return res.json();
      })
      .then((data) => {
        const seleccionados = data.filter((producto) =>
          idsSeleccionados.includes(producto.id)
        );

        setProductos(seleccionados);
      })
      .catch(() => setError("No se pudieron cargar los productos."))
      .finally(() => setCargando(false));
  }, []);

  function eliminarProducto(id) {
    setProductos((actuales) =>
      actuales.filter((producto) => producto.id !== id)
    );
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

  // Determina el animal según los productos seleccionados.
  // Los productos generales (animal = null) no se tienen en cuenta.
  const animales = [
    ...new Set(
      productos
        .map((producto) => producto.animal)
        .filter((animal) => animal !== null)
    ),
  ];

  const animalCombo =
    animales.length === 1 ? animales[0] : null;

  const animalesIncompatibles = animales.length > 1;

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
    !animalesIncompatibles &&
    precioValido;

   async function guardarCombo() {
  setGuardando(true);
  setError("");

  try {
    const respuesta = await fetch("/api/productos/combos", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      credentials: "include",
      body: JSON.stringify({
        nombre,
        precioFinal: Number(precioFinal),
        productosIds: productos.map((producto) => producto.id),
      }),
    });

    const data = await respuesta.json();

    if (!respuesta.ok) {
      throw new Error(data.error || "No se pudo guardar el combo.");
    }

    navigate("/admin/promociones", {
      state: {
        mensaje: "Combo creado correctamente.",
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
        <h1>Combo</h1>

        {cargando && <p>Cargando productos...</p>}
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

              <p>
                Total de los productos: $
                {formatoPrecio(totalOriginal)}
              </p>
            </section>

            <section>
              <h2>Crear combo</h2>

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
                {animalesIncompatibles
                  ? "Productos incompatibles"
                  : animalCombo
                    ? nombresAnimales[animalCombo]
                    : "General"}
              </p>

              {animalesIncompatibles && (
                <p>
                  Los productos seleccionados pertenecen a distintos
                  tipos de animales. Eliminá los productos incompatibles
                  para continuar.
                </p>
              )}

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
            {guardando ? "Guardando..." : "Guardar"}
            </button>
          </>
        )}
      </main>
    </>
  );
}
