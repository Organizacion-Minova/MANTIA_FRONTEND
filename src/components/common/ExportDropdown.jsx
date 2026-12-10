import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Boton } from "./Button";
import exportarIcon from "../../assets/icons/exportar.svg";
import exportarIconDark from "../../assets/icons/exportar2.svg";
import chevronArribaIcon from "../../assets/icons/chevron-arriba.svg";
import chevronArribaIconDark from "../../assets/icons/chevron-arriba2.svg";
import chevronAbajoIcon from "../../assets/icons/chevron-abajo.svg";
import chevronAbajoIconDark from "../../assets/icons/chevron-abajo2.svg";
import excelIcon from "../../assets/icons/excel.svg";
import excelIconDark from "../../assets/icons/excel2.svg";
import pdfIcon from "../../assets/icons/pdf.svg";
import pdfIconDark from "../../assets/icons/pdf2.svg";

export default function ExportDropdown({ opciones, titulo = "Seleccionar formato de exportación" }) {
    const [abierto, setAbierto] = useState(false);
    const [abrirAbajo, setAbrirAbajo] = useState(false);
    const dropdownRef = useRef(null);
    const opcionesRef = useRef(null);

    useLayoutEffect(() => {
        if (!abierto) return;

        const ajustarPosicion = () => {
            const boton = dropdownRef.current?.querySelector("button");
            const menu = opcionesRef.current;
            if (!boton || !menu) return;

            setAbrirAbajo(boton.getBoundingClientRect().top < menu.offsetHeight + 8);
        };

        ajustarPosicion();
        window.addEventListener("resize", ajustarPosicion);
        window.addEventListener("scroll", ajustarPosicion, true);
        return () => {
            window.removeEventListener("resize", ajustarPosicion);
            window.removeEventListener("scroll", ajustarPosicion, true);
        };
    }, [abierto]);

    useEffect(() => {
        if (!abierto) return;

        const cerrarAlHacerClickFuera = (event) => {
            if (!dropdownRef.current?.contains(event.target)) setAbierto(false);
        };
        const cerrarConEscape = (event) => {
            if (event.key === "Escape") setAbierto(false);
        };

        document.addEventListener("pointerdown", cerrarAlHacerClickFuera);
        document.addEventListener("keydown", cerrarConEscape);
        return () => {
            document.removeEventListener("pointerdown", cerrarAlHacerClickFuera);
            document.removeEventListener("keydown", cerrarConEscape);
        };
    }, [abierto]);

    const chevronClaro = abierto && !abrirAbajo ? chevronArribaIcon : chevronAbajoIcon;
    const chevronOscuro = abierto && !abrirAbajo ? chevronArribaIconDark : chevronAbajoIconDark;

    return (
        <div className="export-dropdown" ref={dropdownRef}>
            <Boton
                clase="btn-3 export-dropdown__trigger"
                img={exportarIcon}
                imgDark={exportarIconDark}
                texto="Exportar"
                onClick={() => setAbierto((valor) => !valor)}
                disabled={opciones.every((opcion) => opcion.disabled)}
                titulo={titulo}
            />
            <span className="export-dropdown__chevron" aria-hidden="true">
                <img className="boton-link__icono boton-link__icono--light" src={chevronClaro} alt="" />
                <img className="boton-link__icono boton-link__icono--dark" src={chevronOscuro} alt="" />
            </span>
            {abierto && (
                <div
                    ref={opcionesRef}
                    className={`export-dropdown__opciones${abrirAbajo ? " export-dropdown__opciones--abajo" : ""}`}
                    role="group"
                    aria-label="Formatos de exportación"
                >
                    {opciones.map((opcion) => (
                        <Boton
                            key={opcion.texto}
                            clase="btn-3 export-dropdown__opcion"
                            img={opcion.formato === "excel" ? excelIcon : pdfIcon}
                            imgDark={opcion.formato === "excel" ? excelIconDark : pdfIconDark}
                            texto={opcion.texto}
                            onClick={() => {
                                setAbierto(false);
                                return opcion.onClick();
                            }}
                            disabled={opcion.disabled}
                            titulo={opcion.titulo}
                        />
                    ))}
                </div>
            )}
        </div>
    );
}
