import { Link, useSearchParams } from "react-router-dom";
import PantallaAcceso, { BotonGoogle } from "../components/PantallaAcceso.jsx";

const MENSAJES = {
  // A2: el usuario canceló la autorización en Google
  cancelado:
    "Cancelaste la autorización en Google, así que no se creó ninguna cuenta. Podés intentarlo de nuevo cuando quieras.",
  // A1: ya existe una cuenta con ese perfil o correo
  "cuenta-existente":
    "Ya existe una cuenta asociada a ese perfil de Google. Iniciá sesión en su lugar.",
  fallo: "No pudimos completar el registro con Google. Intentá de nuevo.",
};

export default function Registro() {
  const [params] = useSearchParams();
  const error = params.get("error");
  const mensaje =
    error && Object.hasOwn(MENSAJES, error) ? MENSAJES[error] : null;

  return (
    <PantallaAcceso>
      {mensaje && <p className="aviso aviso-error">{mensaje}</p>}

      {error === "cuenta-existente" && (
        <p className="acceso__pie">
          <Link to="/login">Iniciar sesión</Link>
        </p>
      )}

      <BotonGoogle href="/auth/google/registro" />

      <p className="acceso__pie">
        <Link to="/">Volver al inicio</Link>
      </p>
    </PantallaAcceso>
  );
}
