import { Link } from "react-router-dom";
import Header from "../components/Header.jsx";

export default function PaginaPrincipal() {
  return (
    <>
    <Header />
    <main>
      <h1>PetMarket Club</h1>
      <p>Bienvenido a nuestra tienda para mascotas.</p>

    <Link to="/productos">
        Explorar catálogo
    </Link>
    </main>
    </>
  );
}