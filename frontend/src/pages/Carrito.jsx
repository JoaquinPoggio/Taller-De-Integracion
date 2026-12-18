import { Link } from "react-router-dom";
import Header from "../components/Header.jsx";

export default function Carrito() {
  return (
    <>
    <Header />
    <main>
      <h1>Mi carrito</h1>

      <Link to="/perfil">Volver a mi perfil</Link>

      <p>Tu carrito está vacío.</p>
    </main>
    </>
  );
}