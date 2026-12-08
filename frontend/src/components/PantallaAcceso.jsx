import "./PantallaAcceso.css";

// Huella decorativa: la posición, el giro y el tamaño de cada una están en PantallaAcceso.css
function Huella({ numero, color }) {
  return (
    <span
      className={`acceso__huella acceso__huella--${numero}`}
      aria-hidden="true"
    >
      <img src={`/public/huella-${color}.png`} alt="" />
    </span>
  );
}

// Botón de Google. Es un enlace común (no un Link) porque tiene que salir de la app hacia el backend y Google.
export function BotonGoogle({ href }) {
  return (
    <a className="boton-google" href={href}>
      <img src="/public/img/google.svg" alt="" width="24" height="24" />
      <span>Continuar con Google</span>
    </a>
  );
}

// Fondo, logo y tarjeta del diseño de acceso (Figma: "Login - Email").
// Lo usan Login y Registro; lo que va dentro de la tarjeta llega como children.
export default function PantallaAcceso({ children }) {
  return (
    <div className="acceso">
      <div className="acceso__cabecera">
        <img
          className="acceso__curva"
          src="/public/curva-amarilla.svg"
          alt=""
        />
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
          src="/public/Logo.png"
          alt="PetMarket Club - Cuidamos su bienestar, juntos"
        />

        <section className="acceso__tarjeta">
          <h1 className="acceso__titulo">Bienvenido al Club.</h1>
          <p className="acceso__subtitulo">Inicia sesión o crea una cuenta</p>
          {children}
        </section>
      </main>
    </div>
  );
}
