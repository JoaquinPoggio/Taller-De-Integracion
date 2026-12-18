import { Link } from "react-router-dom";
import Header from "../components/Header.jsx";

export default function Favoritos() {
  return (
    <>
    <Header />
    <main>
      <h1>Mis favoritos</h1>

      <Link to="/perfil">Volver a mi perfil</Link>

      <p>Todavía no tenés productos favoritos.</p>
    </main>
    </>
  );
}