import { useId } from "react";
import { Select } from '../../components/common/forms.jsx';
import NavigationHistory from "../navigation/NavigationHistory";

function PageWelcome({
    titulo,
    descripcion,
    mostrarHistorial = false,
}) {
    const fechaActual = new Date().toLocaleDateString("es-CO", {
        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric",
    });

    return (
        <>
            <div>
            {mostrarHistorial && <NavigationHistory />}

            <div className="welcome">
                <div>
                    <h1>{titulo}</h1>
                    <p>{descripcion}</p>
                </div>

                <div className="date">
                    <i className="fa-solid fa-calendar-days"></i>
                    <span id="fecha"> {fechaActual}</span>
                </div>
            </div>
            </div>
        </>
    );
}



function Searcher({
    value,
    onChange,
    placeholder = "Buscar...",
    rangoFecha,
    onRangoFechaChange,
    filtrosAdicionales = null,
    elementosPorPagina,
    setElementosPorPagina,
    filtrosFechas = [
        { valor: "", etiqueta: "Todas las fechas" },
        { valor: "hoy", etiqueta: "Hoy" },
        { valor: "7_dias", etiqueta: "Últimos 7 días" },
        { valor: "mes", etiqueta: "Este mes" },
        { valor: "anio", etiqueta: "Este año" }
    ],
}) {
    const mostrarFiltroFecha = !!onRangoFechaChange && typeof rangoFecha === "string";
    const mostrarSelectorPagina = elementosPorPagina !== undefined && typeof setElementosPorPagina === "function";
    const idTamanoPagina = useId();

    return (
        <div className="search-filters-section">
            <div className="search-main">
                <div className="search-wrapper">
                    <i className="fa-solid fa-magnifying-glass"></i>
                    <input
                        type="text"
                        id="q"
                        placeholder={placeholder}
                        value={value}
                        onChange={onChange}
                    />
                </div>


                {(mostrarFiltroFecha || filtrosAdicionales || mostrarSelectorPagina) && (
                    <div className="searcher-filters-container">
                        {mostrarFiltroFecha && (
                            <Select
                                label="Fecha"
                                id="filtro-fecha"
                                name="filtro-fecha"
                                value={rangoFecha ?? ""}
                                onChange={(e) => onRangoFechaChange(e.target.value)}
                                opciones={filtrosFechas}
                            />
                        )}
                        {mostrarSelectorPagina && (
                            <Select
                                label="Filas por página"
                                id={idTamanoPagina}
                                name={idTamanoPagina}
                                value={String(elementosPorPagina)}
                                onChange={(event) => setElementosPorPagina(event.target.value)}
                                opciones={[
                                    { valor: "10", etiqueta: "10" },
                                    { valor: "15", etiqueta: "15" },
                                    { valor: "20", etiqueta: "20" },
                                ]}
                            />
                        )}
                        {filtrosAdicionales}
                    </div>
                )}
            </div>
        </div>
    );
}

export { PageWelcome, Searcher };
