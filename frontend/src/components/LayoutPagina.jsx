import { Link } from "react-router-dom";
import { IconoCarrito, IconoChat, IconoLupa, IconoUsuario } from "./Iconos.jsx";
import "./LayoutPagina.css";

// Barra de navegación (Figma: "Component 34").
// Solo "Inicio" existe todavía; el resto se muestra pero sin enlace hasta que esas pantallas existan.
export function Encabezado() {
  return (
    <header className="layout__encabezado">
      <div className="layout__encabezado-interior">
        <Link to="/" className="layout__logo">
          <img src="/public/Logo para header.png" alt="PetMarket Club" />
        </Link>

        <nav className="layout__nav" aria-label="Principal">
          <Link to="/">Inicio</Link>
          <span>Productos</span>
          <span>Promociones</span>
        </nav>

        <div className="layout__buscador">
          <IconoLupa className="layout__buscador-icono" />
          <input
            type="search"
            placeholder="Buscar"
            aria-label="Buscar"
            disabled
          />
        </div>

        <div className="layout__iconos">
          <IconoChat className="layout__icono" />
          <IconoCarrito className="layout__icono" />
          <IconoUsuario className="layout__icono" />
        </div>
      </div>
    </header>
  );
}

// Franja celeste con el perro, el saludo y una bajada (la repiten varias pantallas del mockup).
export function BannerPagina({ titulo, subtitulo }) {
  return (
    <section className="layout__banner">
      <div className="layout__banner-interior">
        <img
          className="layout__banner-azul"
          src="/public/banner-azul.svg"
          alt=""
        />
        <div className="layout__banner-perro">
          <img src="/public/perro_sin_fondo.png" alt="" />
        </div>
        <div className="layout__banner-texto">
          <h1 className="layout__banner-titulo">
            <span>{titulo}</span>
            <img src="/public/huella-azul.png" alt="" />
          </h1>
          {subtitulo && <p className="layout__banner-subtitulo">{subtitulo}</p>}
        </div>
      </div>
    </section>
  );
}

// Pie de página (Figma: "Component 46"). Por ahora es solo visual: nada de lo que muestra está conectado.
export function PiePagina() {
  return (
    <footer className="layout__pie">
      <div className="layout__pie-marcas">
        <img
          src="/public/marca-royal-canin.png"
          alt="Royal Canin"
          style={{ width: 117 }}
        />
        <img
          src="/public/marca-whiskas.png"
          alt="Whiskas"
          style={{ width: 132 }}
        />
        <img
          src="/public/marca-proplan.png"
          alt="Pro Plan"
          style={{ width: 124 }}
        />
        <img src="/public/marca-kongo.png" alt="Kongo" style={{ width: 104 }} />
        <img
          src="/public/marca-old-prince.png"
          alt="Old Prince"
          style={{ width: 116 }}
        />
      </div>

      <div className="layout__pie-columnas">
        <div className="layout__pie-novedades">
          <h2>Registrate para saber mas</h2>
          <p>
            Sé el primero en enterarte de nuestras ofertas especiales,
            lanzamientos de nuevos productos y eventos.
          </p>
          <div className="layout__pie-correo">
            <input
              type="email"
              placeholder="Direccion Email"
              aria-label="Dirección de email"
              disabled
            />
            <span>Iniciar Sesion</span>
          </div>
        </div>

        <div>
          <h3>Tienda</h3>
          <ul>
            <li>Combos</li>
            <li>Perros</li>
            <li>Gatos</li>
            <li>Aves</li>
            <li>Indumentaria</li>
            <li>Alimentos</li>
          </ul>
        </div>

        <div>
          <h3>Informacion</h3>
          <ul>
            <li>Sobre Nostros</li>
            <li>Responsabilidad</li>
            <li>Tecnologia e innovacion</li>
            <li>Explora nuestras historias</li>
          </ul>
        </div>

        <div>
          <h3>Contacto</h3>
          <ul>
            <li>Telefono: 11-2345678</li>
          </ul>
          <h3 className="layout__pie-pagos">Metodos de pago</h3>
          <img
            src="/public/mercado-pago.svg"
            alt="Mercado Pago"
            width="104"
            height="46"
          />
        </div>

        <div>
          <h3>Ayuda</h3>
          <ul>
            <li>Centro de Ayuda</li>
            <li>Estado de pedido</li>
            <li>Tamaño de carta</li>
            <li>Devoluciones &amp; Garantias</li>
          </ul>
        </div>
      </div>
    </footer>
  );
}

// Encabezado + banner + contenido + pie, para las pantallas internas de la tienda.
export default function LayoutPagina({ titulo, subtitulo, children }) {
  return (
    <div className="layout">
      <Encabezado />
      <BannerPagina titulo={titulo} subtitulo={subtitulo} />
      <main className="layout__contenido">{children}</main>
      <PiePagina />
    </div>
  );
}
