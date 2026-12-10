// Junto al logo: muestra si MANTIA está sin conexión o enviando lo que se guardó sin internet.
// Con conexión y nada pendiente no ocupa espacio (solo aparece "Sincronizado" unos segundos).
import { useEffect, useState, useSyncExternalStore } from "react";
import { obtenerEstadoConexion, sincronizar, suscribirConexion } from "../../offline/sincronizacion";

const SEGUNDOS_AVISO_LISTO = 4;

export default function IndicadorConexion() {
    const { enLinea, sincronizando, pendientes, usandoCopia } = useSyncExternalStore(suscribirConexion, obtenerEstadoConexion);
    const [recienSincronizado, setRecienSincronizado] = useState(false);

    useEffect(() => {
        let temporizador = null;
        const alSincronizar = () => {
            setRecienSincronizado(true);
            window.clearTimeout(temporizador);
            temporizador = window.setTimeout(() => setRecienSincronizado(false), SEGUNDOS_AVISO_LISTO * 1000);
        };
        window.addEventListener("offline:sincronizado", alSincronizar);
        return () => {
            window.removeEventListener("offline:sincronizado", alSincronizar);
            window.clearTimeout(temporizador);
        };
    }, []);

    let modo = null;
    if (sincronizando) modo = "sincronizando";
    else if (!enLinea || usandoCopia) modo = "sin-conexion";
    else if (pendientes > 0) modo = "pendiente";
    else if (recienSincronizado) modo = "listo";
    if (!modo) return null;

    const textos = {
        "sin-conexion": {
            icono: "fa-solid fa-cloud-arrow-up",
            texto: pendientes > 0 ? `Sin conexión · ${pendientes} por enviar` : "Sin conexión",
            titulo: "Estás sin internet. Ves lo último que se guardó en este dispositivo y los formatos que llenes se enviarán solos cuando vuelva la conexión.",
        },
        sincronizando: {
            icono: "fa-solid fa-rotate fa-spin",
            texto: `Sincronizando${pendientes ? ` ${pendientes}` : ""}…`,
            titulo: "Enviando los registros guardados sin conexión.",
        },
        pendiente: {
            icono: "fa-solid fa-rotate",
            texto: `${pendientes} por enviar`,
            titulo: "Hay registros guardados sin conexión. Pulsa para enviarlos ahora.",
        },
        listo: {
            icono: "fa-solid fa-circle-check",
            texto: "Sincronizado",
            titulo: "Todo lo guardado sin conexión ya se envió.",
        },
    }[modo];

    return (
        <button
            type="button"
            className={`indicador-conexion indicador-conexion--${modo}`}
            title={textos.titulo}
            aria-live="polite"
            onClick={() => sincronizar()}
            disabled={modo === "sincronizando"}
        >
            <i className={textos.icono} aria-hidden="true"></i>
            <span>{textos.texto}</span>
        </button>
    );
}
