
import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import Header from "../components/Header.jsx";

export default function CrearPromocion() {
  const location = useLocation();
  const navigate = useNavigate();

  const modoEdicion = location.state?.modoEdicion || false;
  const oferta = location.state?.oferta || null;

  const idsSeleccionados = modoEdicion
    ? oferta?.productosIds || []
    : location.state?.productosSeleccionados || [];

  const [productos, setProductos] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [errorCarga, setErrorCarga] = useState("");
  const [errorGuardado, setErrorGuardado] = useState("");

  const [descuento, setDescuento] = useState(
    oferta?.descuento?.toString() || ""
  );
  const [fechaInicio, setFechaInicio] = useState(
    oferta?.fechaInicio?.slice(0, 10) || ""
  );
  const [fechaFin, setFechaFin] = useState(
    oferta?.fechaFin?.slice(0, 10) || ""
  );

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
      .catch(() =>
        setErrorCarga("No se pudieron cargar los productos.")
      )
      .finally(() => setCargando(false));
  }, []);

  function eliminarProducto(id) {
    setProductos((actuales) =>
      actuales.filter((producto) => producto.id !== id)
    );
  }

  function calcularPrecioConDescuento(precio) {
    return Number(precio) * (1 - Number(descuento) / 100);
  }

  function formatoPrecio(precio) {
    return Number(precio).toLocaleString("es-AR", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
  }

  function formularioValido() {
    return (
      descuento !== "" &&
      fechaInicio !== "" &&
      fechaFin !== "" &&
      fechaInicio <= fechaFin &&
      productos.length > 0
    );
  }

  async function guardarPromocion() {
    setErrorGuardado("");

    if (!formularioValido()) {
      setErrorGuardado(
        "Completá todos los campos y verificá las fechas."
      );
      return;
    }

    setGuardando(true);

    try {
      const respuesta = await fetch(
        modoEdicion
          ? `/api/productos/promociones/${oferta.id}`
          : "/api/productos/promociones",
        {
        method: modoEdicion ? "PUT" : "POST",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "include",
        body: JSON.stringify({
          descuento: Number(descuento),
          fechaInicio,
          fechaFin,
          productosIds: productos.map((producto) => producto.id),
        }),
      });

      const data = await respuesta.json();

      if (!respuesta.ok) {
        throw new Error(
          data.error || "No se pudo guardar la promoción."
        );
      }

      navigate("/admin/promociones", {
        state: {
          mensaje: modoEdicion
            ? "Promoción actualizada correctamente."
            : "Promoción creada correctamente.",
        },
      });
    } catch (error) {
      setErrorGuardado(error.message);
    } finally {
      setGuardando(false);
    }
  }

  return (
    <>
      <Header />

      <main>
        <h1>{modoEdicion ? "Editar promoción" : "Crear promoción"}</h1>

        {cargando && <p>Cargando productos...</p>}
        {errorCarga && <p>{errorCarga}</p>}

        {!cargando && !errorCarga && (
          <>
            <section>
              <h2>Productos seleccionados</h2>

              {productos.length === 0 && (
                <p>{modoEdicion
                  ? "Esta promoción no tiene productos asociados."
                  : "No hay productos seleccionados."}
                </p>
              )}

              {productos.map((producto) => (
                <div key={producto.id}>
                  <span>{producto.nombre}</span>
                  <span>{producto.categoria.nombre}</span>
                  <span>${formatoPrecio(producto.precio)}</span>
                  <span>
                    {producto.etiqueta?.nombre || "Sin etiquetas"}
                  </span>

                  <button
                    type="button"
                    onClick={() => eliminarProducto(producto.id)}
                  >
                    Eliminar
                  </button>
                </div>
              ))}
            </section>

            <section>
              <h2>{modoEdicion ? "Editar datos" : "Crear"}</h2>

              <label>
                Descuento:
                <select
                  value={descuento}
                  onChange={(e) => setDescuento(e.target.value)}
                >
                  <option value="">Seleccionar</option>
                  {[10, 20, 30, 40, 50, 60].map((valor) => (
                    <option key={valor} value={valor}>
                      {valor}%
                    </option>
                  ))}
                </select>
              </label>

              <label>
                Fecha de inicio:
                <input
                  type="date"
                  value={fechaInicio}
                  onChange={(e) => setFechaInicio(e.target.value)}
                />
              </label>

              <label>
                Fecha de fin:
                <input
                  type="date"
                  value={fechaFin}
                  min={fechaInicio || undefined}
                  onChange={(e) => setFechaFin(e.target.value)}
                />
              </label>
            </section>

            <section>
              <h2>Productos seleccionados con el descuento aplicado</h2>

              {productos.map((producto) => (
                <div key={producto.id}>
                  <span>{producto.nombre}</span>
                  <span>${formatoPrecio(producto.precio)}</span>
                  <span>
                    {descuento
                      ? `$${formatoPrecio(
                          calcularPrecioConDescuento(producto.precio)
                        )}`
                      : "Seleccioná un descuento"}
                  </span>
                </div>
              ))}
            </section>

            {errorGuardado && <p>{errorGuardado}</p>}

            <button
              type="button"
              onClick={() => navigate("/admin/promociones")}
              disabled={guardando}
            >
              Cancelar
            </button>

            <button
              type="button"
              onClick={guardarPromocion}
              disabled={!formularioValido() || guardando}
            >
              {guardando
                ? modoEdicion
                  ? "Actualizando..."
                  : "Guardando..."
                : modoEdicion
                  ? "Actualizar"
                  : "Guardar"}
            </button>
          </>
        )}
      </main>
    </>
  );
}
