import { Link, Navigate, useSearchParams } from "react-router-dom";
import { useSesion } from "../useSesion.js";

const MENSAJES = {
  // A1: el usuario canceló la autorización en Google
  cancelado:
    "Cancelaste la autorización en Google, así que no se inició la sesión. Podés intentarlo de nuevo cuando quieras.",
  // A1: la autenticación falló
  fallo: "No pudimos iniciar sesión con Google. Intentá de nuevo.",
  // A2: no existe una cuenta asociada a ese perfil
  "cuenta-inexistente":
    "No hay ninguna cuenta registrada con ese perfil de Google. Podés crear una.",
};

export default function Login() {
  const [params] = useSearchParams();
  const { usuario, cargando } = useSesion();
  const error = params.get("error");
  const mensaje =
    error && Object.hasOwn(MENSAJES, error) ? MENSAJES[error] : null;

  // Si ya hay una sesión iniciada, no tiene sentido mostrar el login
  if (!cargando && usuario) return <Navigate to="/" replace />;

  return (
    <main className="contenedor contenedor-angosto">
      <h1>Iniciar sesión</h1>
      <p>Ingresá con tu cuenta de Google para acceder a tu cuenta.</p>

      {mensaje && <p className="aviso aviso-error">{mensaje}</p>}

      {error === "cuenta-inexistente" && (
        <p>
          <Link to="/registro">Crear una cuenta</Link>
        </p>
      )}

      {/* Es un enlace común (no un Link) porque tiene que salir de la app hacia el backend y Google */}
      <a className="boton-google" href="/auth/google/login">
        Continuar con Google
      </a>

      <p>
        ¿No tenés cuenta? <Link to="/registro">Registrate</Link>
      </p>
      <p>
        <Link to="/">Volver al inicio</Link>
      </p>
    </main>
  );
}
