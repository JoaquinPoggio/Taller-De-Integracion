
import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import Header from "../components/Header.jsx";

export default function CrearPromocion() {
  const location = useLocation();
  const navigate = useNavigate();

  const idsSeleccionados =
    location.state?.productosSeleccionados || [];

  const [productos, setProductos] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState("");

  const [descuento, setDescuento] = useState("");
  const [fechaInicio, setFechaInicio] = useState("");
  const [fechaFin, setFechaFin] = useState("");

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

  function calcularPrecioConDescuento(precio) {
    return Number(precio) * (1 - Number(descuento) / 100);
  }

  function formatoPrecio(precio) {
    return Number(precio).toLocaleString("es-AR", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
  }

  return (
    <>
      <Header />

      <main>
        <h1>Promoción</h1>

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
              <h2>Crear</h2>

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

            <button
              type="button"
              onClick={() => navigate("/admin/promociones")}
            >
              Cancelar
            </button>

            <button type="button" disabled>
              Guardar
            </button>
          </>
        )}
      </main>
    </>
  );
}
