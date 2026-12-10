// Micrófono del chat de MANTIA IA: dicta la pregunta y la envía sola al terminar de hablar.
// Solo aparece en navegadores que permiten dictar (Chrome y Edge).
import { useEffect, useRef, useState } from "react";
import { Reconocimiento } from "../../utils/voz";
import { useToast } from "../../context/ToastContext";

export default function BotonDictar({ deshabilitado, onParcial, onFinal }) {
    const [escuchando, setEscuchando] = useState(false);
    const { advertencia } = useToast();
    const reconocimientoRef = useRef(null);

    useEffect(() => () => reconocimientoRef.current?.abort(), []);

    if (!Reconocimiento) return null;

    const alternar = () => {
        if (escuchando) {
            reconocimientoRef.current?.stop();
            return;
        }
        const r = new Reconocimiento();
        r.lang = "es-CO";
        r.interimResults = true;
        r.maxAlternatives = 1;
        let texto = "";
        r.onresult = (e) => {
            texto = Array.from(e.results).map((res) => res[0].transcript).join(" ").trim();
            onParcial(texto);
        };
        r.onerror = (e) => {
            if (e.error === "aborted") return;
            advertencia(e.error === "not-allowed" || e.error === "service-not-allowed"
                ? "Permite el micrófono en el navegador para dictar."
                : e.error === "no-speech" ? "No te escuché. Intenta de nuevo." : "No se pudo usar el micrófono.", "Dictado");
        };
        r.onend = () => {
            setEscuchando(false);
            reconocimientoRef.current = null;
            if (texto) onFinal(texto);
        };
        reconocimientoRef.current = r;
        setEscuchando(true);
        try {
            r.start();
        } catch {
            setEscuchando(false);
        }
    };

    const titulo = escuchando ? "Dejar de escuchar" : "Hablarle a MANTIA IA";

    return (
            <button
                type="button"
                className={"mc-send mc-mic" + (escuchando ? " mc-mic--escuchando" : "")}
                title={titulo}
                aria-label={titulo}
                aria-pressed={escuchando}
                disabled={deshabilitado && !escuchando}
                onClick={alternar}
            >
                <i className={escuchando ? "fa-solid fa-stop" : "fa-solid fa-microphone"} aria-hidden="true"></i>
            </button>
    );
}
