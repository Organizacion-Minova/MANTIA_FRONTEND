import { useLocation, useNavigate } from "react-router-dom";

export default function PublicBackButton() {
  const location = useLocation();
  const navigate = useNavigate();

  const regresar = () => {
    const paginaAnterior = location.state?.returnTo;
    const mismaRuta =
      typeof paginaAnterior === "string" &&
      paginaAnterior.split(/[?#]/, 1)[0] === location.pathname;
    const rutaInterna =
      typeof paginaAnterior === "string" &&
      paginaAnterior.startsWith("/") &&
      !paginaAnterior.startsWith("//") &&
      !paginaAnterior.includes("\\") &&
      !mismaRuta;

    if (rutaInterna) {
      navigate(paginaAnterior, { replace: true });
      return;
    }

    const indiceHistorial = window.history.state?.idx;
    if (Number.isInteger(indiceHistorial) && indiceHistorial > 0) {
      navigate(-1);
      return;
    }

    navigate("/", { replace: true });
  };

  return (
    <button
      type="button"
      className="mt-public-back-button"
      onClick={regresar}
      aria-label="Volver a la página anterior"
    >
      <i className="fa-solid fa-arrow-left" aria-hidden="true"></i>
      Volver
    </button>
  );
}
