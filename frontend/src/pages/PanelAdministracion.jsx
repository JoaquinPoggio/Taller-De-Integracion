
import { Link } from "react-router-dom";
import Header from "../components/Header.jsx";

export default function PanelAdministracion() {
  return (
    <>
      <Header />
      <main>
        <h1>Panel de administración</h1>

        <Link to="/admin/promociones">
          Promociones
        </Link>
      </main>
    </>
  );
}
