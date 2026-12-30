
import "./PantallaAcceso.css";

// Huellas decorativas
function Huella({ numero, color }) {
  return (
    <span
      className={`acceso__huella acceso__huella--${numero}`}
      aria-hidden="true"
    >
      <img src={`/huella-${color}.png`} alt="" />
    </span>
  );
}

// Botón de Google
export function BotonGoogle({ href }) {
  return (
    <a className="boton-google" href={href}>
      <img src="/google.png" alt="" width="24" height="24" />
      <span>Continuar con Google</span>
    </a>
  );
}

// Fondo, logo y tarjeta del diseño de acceso
export default function PantallaAcceso({ children }) {
  return (
    <div className="acceso">
      <div className="acceso__cabecera">
        <Huella numero={1} color="azul" />
        <Huella numero={2} color="azul" />
        <Huella numero={3} color="amarilla" />
        <Huella numero={4} color="amarilla" />
        <Huella numero={5} color="amarilla" />
      </div>

      <Huella numero={6} color="amarilla" />
      <Huella numero={7} color="amarilla" />
      <Huella numero={8} color="amarilla" />
      <Huella numero={9} color="amarilla" />

      <main className="acceso__contenido">
        <img
          className="acceso__logo"
          src="/Logo.png"
          alt="PetMarket Club - Cuidamos su bienestar, juntos"
        />

        <section className="acceso__tarjeta">
          <h1 className="acceso__titulo">Bienvenido al Club.</h1>
          <p className="acceso__subtitulo">
            Inicia sesión o crea una cuenta
          </p>
          {children}
        </section>
      </main>
    </div>
  );
}
