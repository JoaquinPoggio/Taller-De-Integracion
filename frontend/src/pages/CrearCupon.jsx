
import { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import Header from "../components/Header.jsx";

export default function CrearCupon() {
  const navigate = useNavigate();
  const location = useLocation();

  const modoEdicion = location.state?.modoEdicion === true;
  const oferta = location.state?.oferta;

  const [codigo, setCodigo] = useState(oferta?.codigo || "");
  const [tipoDescuento, setTipoDescuento] = useState(
    oferta?.tipoDescuento || "PORCENTAJE"
  );
  const [valor, setValor] = useState(
    oferta?.valor !== undefined ? String(oferta.valor) : ""
  );
  const [fechaInicio, setFechaInicio] = useState(
    oferta?.fechaInicio
      ? new Date(oferta.fechaInicio).toISOString().slice(0, 10)
      : ""
  );
  const [fechaFin, setFechaFin] = useState(
    oferta?.fechaFin
      ? new Date(oferta.fechaFin).toISOString().slice(0, 10)
      : ""
  );

  const [error, setError] = useState("");
  const [guardando, setGuardando] = useState(false);

  async function guardarCupon(e) {
    e.preventDefault();
    setError("");

    if (!codigo.trim()) {
      setError("Ingresá un código para el cupón.");
      return;
    }

    if (!Number.isFinite(Number(valor)) || Number(valor) <= 0) {
      setError("El valor del descuento debe ser mayor a cero.");
      return;
    }

    if (tipoDescuento === "PORCENTAJE" && Number(valor) > 100) {
      setError("El porcentaje no puede superar el 100%.");
      return;
    }

    if (!fechaInicio || !fechaFin || fechaInicio > fechaFin) {
      setError("Revisá las fechas de vigencia.");
      return;
    }

    try {
      setGuardando(true);

      const respuesta = await fetch(
        modoEdicion
          ? `/api/admin/cupones/${oferta.id}`
          : "/api/admin/cupones",
        {
          method: modoEdicion ? "PUT" : "POST",
          headers: {
            "Content-Type": "application/json",
          },
          credentials: "include",
          body: JSON.stringify({
            codigo,
            tipoDescuento,
            valor: Number(valor),
            fechaInicio,
            fechaFin,
          }),
        }
      );

      const data = await respuesta.json();

      if (!respuesta.ok) {
        throw new Error(data.error || "No se pudo guardar el cupón.");
      }

      navigate("/admin/promociones");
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
        <h1>{modoEdicion ? "Modificar cupón" : "Crear cupón"}</h1>

        <form onSubmit={guardarCupon}>
          <div>
            <label htmlFor="codigo">Código del cupón</label>
            <input
              id="codigo"
              type="text"
              value={codigo}
              onChange={(e) => setCodigo(e.target.value)}
              placeholder="Ejemplo: VERANO2027"
              required
            />
          </div>

          <div>
            <label htmlFor="tipoDescuento">Tipo de descuento</label>
            <select
              id="tipoDescuento"
              value={tipoDescuento}
              onChange={(e) => setTipoDescuento(e.target.value)}
            >
              <option value="PORCENTAJE">Porcentaje</option>
              <option value="MONTO_FIJO">Monto fijo</option>
            </select>
          </div>

          <div>
            <label htmlFor="valor">
              {tipoDescuento === "PORCENTAJE"
                ? "Porcentaje de descuento"
                : "Monto de descuento"}
            </label>
            <input
              id="valor"
              type="number"
              min="0.01"
              step="0.01"
              max={tipoDescuento === "PORCENTAJE" ? "100" : undefined}
              value={valor}
              onChange={(e) => setValor(e.target.value)}
              required
            />
          </div>

          <div>
            <label htmlFor="fechaInicio">Fecha de inicio</label>
            <input
              id="fechaInicio"
              type="date"
              value={fechaInicio}
              onChange={(e) => setFechaInicio(e.target.value)}
              required
            />
          </div>

          <div>
            <label htmlFor="fechaFin">Fecha de finalización</label>
            <input
              id="fechaFin"
              type="date"
              min={fechaInicio || undefined}
              value={fechaFin}
              onChange={(e) => setFechaFin(e.target.value)}
              required
            />
          </div>

          {error && <p>{error}</p>}

          <button type="submit" disabled={guardando}>
            {guardando
              ? "Guardando..."
              : modoEdicion
                ? "Guardar cambios"
                : "Crear cupón"}
          </button>

          <button
            type="button"
            onClick={() => navigate("/admin/promociones")}
            disabled={guardando}
          >
            Cancelar
          </button>
        </form>
      </main>
    </>
  );
}
