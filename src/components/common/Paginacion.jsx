import { useId, useState } from "react";
import { Boton } from "./Button";
import { Select } from "./forms";
import  paginacionDerecha  from "../../assets/icons/paginacion-derecha.svg";
import paginacionIzquierda from "../../assets/icons/paginacion-izquierda.svg";
export function usePaginacion(datos, elementosPorPaginaInicial = 6) {
    const [paginaActual, setPaginaActual] = useState(1);
    const [elementosPorPagina, setElementosPorPaginaState] = useState(elementosPorPaginaInicial);

    const totalPaginas = Math.ceil(datos.length / elementosPorPagina);

    const indiceInicio = (paginaActual - 1) * elementosPorPagina;
    const indiceFin = indiceInicio + elementosPorPagina;
    const datosPagina = datos.slice(indiceInicio, indiceFin);

    const setElementosPorPagina = (nuevoTamano) => {
        setPaginaActual(1);
        setElementosPorPaginaState(Number(nuevoTamano));
    };

    return {
        datosPagina,
        paginaActual,
        totalPaginas,
        setPaginaActual,
        elementosPorPagina,
        setElementosPorPagina,
    };
}
export function Paginacion({
    paginaActual,
    totalPaginas,
    totalDatos = 0,
    setPaginaActual,
    elementosPorPagina,
    setElementosPorPagina,
    mostrarSelectorEnPaginacion = false,
    maxBotonesVisibles = 4,
}) {
    const idTamanoPagina = useId();
    const paginasVisibles = Math.max(totalPaginas, 1);
    let inicio = Math.max(1, paginaActual - Math.floor(maxBotonesVisibles / 2));
    let fin = inicio + maxBotonesVisibles - 1;

    if (fin > paginasVisibles) {
        fin = paginasVisibles;
        inicio = Math.max(1, fin - maxBotonesVisibles + 1);
    }

    const numerosVisibles = [];
    for (let i = inicio; i <= fin; i++) {
        numerosVisibles.push(i);
    }

    return (
        <div className="paginacion-wrapper">
            <div className="paginacion-container">
                <Boton
                    onClick={() => setPaginaActual(paginaActual - 1)}
                    disabled={paginaActual <= 1}
                    clase="btn-2"
                    img={paginacionIzquierda}
                />

                {numerosVisibles.map((numero) => (
                    <Boton
                        key={numero}
                        onClick={() => setPaginaActual(numero)}
                        clase={numero === paginaActual ? "btn-azul" : "btn-2"}
                        texto={numero}
                    />
                ))}

                <Boton
                    onClick={() => setPaginaActual(paginaActual + 1)}
                    disabled={paginaActual >= paginasVisibles}
                    clase="btn-2"
                    img={paginacionDerecha}
                />
                {mostrarSelectorEnPaginacion && elementosPorPagina !== undefined && setElementosPorPagina && (
                    <Select
                        label="Filas por página"
                        id={idTamanoPagina}
                        name={idTamanoPagina}
                        value={String(elementosPorPagina)}
                        onChange={(event) => setElementosPorPagina(event.target.value)}
                        opciones={[10, 15, 20].map((tamano) => ({ valor: String(tamano), etiqueta: tamano }))}
                    />
                )}
            </div>
            <span className="paginacion-resumen">Total de registros: {totalDatos}</span>
        </div>
    );
}
