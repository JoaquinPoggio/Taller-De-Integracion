import { Link } from "react-router-dom";
import { useSesion } from "../useSesion.js";
import Header from "../components/Header.jsx";

export default function Perfil() {
  const { usuario, cargando, cerrarSesion } = useSesion();

  if (cargando) return null;
  if (!usuario) return null;

  return (
    <>
    <Header />
    <main>
      <h1>Mi perfil</h1>

      <section>
        <h2>Hola, {usuario.nombre}</h2>
        <p>{usuario.correo}</p>
      </section>

      <nav>
        <Link to="/favoritos">Mis favoritos</Link>
        <Link to="/carrito">Mi carrito</Link>
       
        {usuario.rol === "ADMINISTRADOR" && (
        <Link to="/admin">
          Panel de administración
        </Link>
        )}
        
      </nav>

      <button onClick={cerrarSesion}>
        Cerrar sesión
      </button>
    </main>
    </>
  );
}