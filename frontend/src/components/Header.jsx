import { Link } from "react-router-dom";

export default function Header() {
  return (
    <header>
      <nav>
        <Link to="/principal">PetMarket Club</Link>

        <Link to="/productos">Catálogo</Link>

        <Link to="/perfil">Mi perfil</Link>

        <Link to="/carrito">Mi carrito</Link>
      </nav>
    </header>
  );
}