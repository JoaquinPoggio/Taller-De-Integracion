import { useEffect, useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { useSesion } from "../useSesion.js";
import LayoutPagina from "../components/LayoutPagina.jsx";
import {
  IconoCamara,
  IconoFlecha,
  IconoSubir,
  IconoUbicacion,
  IconoUsuario,
} from "../components/Iconos.jsx";
import "./CompletarPerfil.css";

const VALORES_INICIALES = {
  nombreUsuario: "",
  contacto: "",
  calle: "",
  numero: "",
  localidad: "",
  codigoPostal: "",
  provinciaId: "",
  referencia: "",
};

// Un campo del formulario con su etiqueta y su mensaje de error
function Campo({ etiqueta, nombre, valores, errores, onChange, ...resto }) {
  return (
    <label className="perfil__campo">
      <span className="perfil__etiqueta">{etiqueta}</span>
      <input
        className="perfil__entrada"
        name={nombre}
        value={valores[nombre]}
        onChange={onChange}
        aria-invalid={Boolean(errores[nombre])}
        {...resto}
      />
      {errores[nombre] && (
        <small className="perfil__error">{errores[nombre]}</small>
      )}
    </label>
  );
}

export default function CompletarPerfil() {
  const navigate = useNavigate();
  const { usuario, cargando } = useSesion();
  const [provincias, setProvincias] = useState([]);
  const [valores, setValores] = useState(VALORES_INICIALES);
  const [errores, setErrores] = useState({});
  const [errorGeneral, setErrorGeneral] = useState("");
  const [enviando, setEnviando] = useState(false);

  useEffect(() => {
    fetch("/api/provincias")
      .then((res) => res.json())
      .then((data) => setProvincias(data.provincias))
      .catch(() => setErrorGeneral("No se pudieron cargar las provincias."));
  }, []);

  function cambiar(evento) {
    const { name, value } = evento.target;
    setValores((anteriores) => ({ ...anteriores, [name]: value }));
  }

  async function enviar(evento) {
    evento.preventDefault();
    setEnviando(true);
    setErrores({});
    setErrorGeneral("");

    try {
      const res = await fetch("/api/perfil", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(valores),
      });

      if (res.ok) {
        navigate("/?registro=ok");
        return;
      }

      const data = await res.json().catch(() => ({}));
      if (data.errores) {
        setErrores(data.errores);
      } else {
        setErrorGeneral(
          data.error || "No pudimos guardar tus datos. Intentá de nuevo.",
        );
      }
    } catch {
      setErrorGeneral("No se pudo conectar con el servidor.");
    } finally {
      setEnviando(false);
    }
  }

  if (cargando) return null;
  if (!usuario) return <Navigate to="/registro" replace />;
  if (usuario.perfilCompleto) return <Navigate to="/" replace />;

  const comunes = { valores, errores, onChange: cambiar };
  const primerNombre = usuario.nombre.split(" ")[0];

  return (
    <LayoutPagina
      titulo={`Hola, ${primerNombre}`}
      subtitulo="Completá tu información personal"
    >
      <section className="perfil">
        <div className="perfil__cabecera">
          <IconoUsuario className="perfil__icono-titulo" />
          <h2 className="perfil__titulo">Completar datos de usuario</h2>
        </div>

        {errorGeneral && (
          <p className="aviso aviso-error perfil__aviso">{errorGeneral}</p>
        )}

        <form onSubmit={enviar} noValidate>
          <div className="perfil__datos">
            {/* La foto todavía no existe en el sistema: se muestra el lugar, sin función */}
            <div className="perfil__foto">
              <div className="perfil__avatar">
                <IconoUsuario className="perfil__avatar-icono" />
                <span className="perfil__camara">
                  <IconoCamara />
                </span>
              </div>
              <button
                type="button"
                className="perfil__cambiar-foto"
                disabled
                title="Próximamente"
              >
                <IconoSubir />
                <span>Cambiar foto</span>
              </button>
              <p className="perfil__nota-foto">JPG, PNG (máx. 2MB)</p>
            </div>

            <div className="perfil__columna">
              <Campo
                etiqueta="Nombre usuario"
                nombre="nombreUsuario"
                placeholder="Ej: juan_perez"
                maxLength={50}
                autoComplete="username"
                {...comunes}
              />

              <label className="perfil__campo">
                <span className="perfil__etiqueta">Email</span>
                <input
                  className="perfil__entrada"
                  value={usuario.correo ?? ""}
                  readOnly
                  disabled
                />
              </label>

              <Campo
                etiqueta="Teléfono"
                nombre="contacto"
                placeholder="Ej: +54-233242352"
                maxLength={30}
                type="tel"
                autoComplete="tel"
                {...comunes}
              />
            </div>
          </div>

          <hr className="perfil__separador" />

          <h3 className="perfil__subtitulo">
            <IconoUbicacion className="perfil__icono-ubicacion" />
            <span>Datos de Ubicación</span>
          </h3>

          <div className="perfil__ubicacion">
            <Campo
              etiqueta="Calle"
              nombre="calle"
              placeholder="Ej: Alberdi"
              maxLength={100}
              autoComplete="address-line1"
              {...comunes}
            />
            <Campo
              etiqueta="Localidad"
              nombre="localidad"
              placeholder="Ej: Concepción del Uruguay"
              maxLength={100}
              autoComplete="address-level2"
              {...comunes}
            />

            <label className="perfil__campo">
              <span className="perfil__etiqueta">Provincia</span>
              <span className="perfil__selector">
                <select
                  className="perfil__entrada"
                  name="provinciaId"
                  value={valores.provinciaId}
                  onChange={cambiar}
                  aria-invalid={Boolean(errores.provinciaId)}
                >
                  <option value="">Elegí una provincia</option>
                  {provincias.map((provincia) => (
                    <option key={provincia.id} value={provincia.id}>
                      {provincia.nombre}
                    </option>
                  ))}
                </select>
                <IconoFlecha className="perfil__flecha" />
              </span>
              {errores.provinciaId && (
                <small className="perfil__error">{errores.provinciaId}</small>
              )}
            </label>

            <Campo
              etiqueta="Código postal"
              nombre="codigoPostal"
              placeholder="Ej: 3260"
              maxLength={8}
              autoComplete="postal-code"
              {...comunes}
            />
            <Campo
              etiqueta="Número"
              nombre="numero"
              placeholder="Ej: 1245"
              maxLength={10}
              {...comunes}
            />
            <Campo
              etiqueta="Piso, depto. o referencias (opcional)"
              nombre="referencia"
              placeholder="Ej: Piso 2, depto B"
              maxLength={100}
              {...comunes}
            />
          </div>

          <div className="perfil__acciones">
            <button
              className="perfil__guardar"
              type="submit"
              disabled={enviando}
            >
              {enviando ? "Guardando..." : "Guardar"}
            </button>
          </div>
        </form>
      </section>
    </LayoutPagina>
  );
}
