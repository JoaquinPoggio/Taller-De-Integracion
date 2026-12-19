import { Link } from "react-router-dom";
import Header from "../components/Header.jsx";

export default function PaginaPrincipal() {
  return (
    <div className="home-invitado">
      <Header />

      <main className="home-contenido">
        <section className="home-banner">
          <div className="home-banner-texto">
            <h1>PetMarket Club</h1>
            <p>Todo lo que tu mascota necesita, en un solo lugar.</p>

            <Link to="/productos" className="home-banner-boton">
              Explorar catálogo
            </Link>
          </div>
        </section>

        <section className="home-categorias">
          <h2>Explorá nuestras categorías</h2>

          <div className="home-categorias-grid">
            <Link to="/productos" className="home-categoria-card">
              <h3>Alimentos</h3>
              <p>Encontrá la mejor alimentación para tu mascota.</p>
            </Link>

            <Link to="/productos" className="home-categoria-card">
              <h3>Accesorios</h3>
              <p>Todo para su comodidad y diversión.</p>
            </Link>

            <Link to="/productos" className="home-categoria-card">
              <h3>Higiene y cuidado</h3>
              <p>Productos para mantenerlo siempre saludable.</p>
            </Link>
          </div>
        </section>
      </main>
    </div>
  );
}
