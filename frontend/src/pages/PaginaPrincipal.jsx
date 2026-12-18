import { Link } from "react-router-dom";

export default function PaginaPrincipal() {
  return (
    <main>
      <h1>PetMarket Club</h1>
      <p>Bienvenido a nuestra tienda para mascotas.</p>

    <Link to="/productos">
        Explorar catálogo
    </Link>
    </main>
  );
}