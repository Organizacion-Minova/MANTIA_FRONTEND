// MANTIA Verifica: casilla "Confirmo que soy una persona" con ruedita, hecha por MANTIA.
// No necesita internet: todo lo resuelve el servidor de MANTIA (también en la red local de la mina).
//
// Uso (igual que antes): <Captcha onToken={setCaptchaToken} reiniciar={contador} />
//   - onToken recibe el token "mv_..." cuando la persona queda verificada ("" si no).
//   - reiniciar: súbele 1 después de un envío fallido; cada token sirve una sola vez.
//
// Cómo funciona:
//   1. Al abrir la página se pide un desafío y el navegador calcula en segundo plano una
//      prueba de trabajo (components/verifica/pruebaTrabajo.js). La persona no ve nada.
//   2. Mientras tanto se cuentan señales de comportamiento: movimiento, teclas, toques y tiempo.
//   3. Al marcar la casilla gira la ruedita y se envía todo. Si está en orden queda verificada
//      sin resolver nada. Se pide un reto minero (arrastrar el casco al minero o elegir la
//      herramienta correcta, ver components/verifica/RetoMinero.jsx) si algo se ve raro, si no hay conexión
//      a internet, o si es un navegador nuevo / ventana de incógnito (el servidor recuerda los
//      navegadores donde ya se inició sesión con una cookie de "dispositivo de confianza").
import { useCallback, useEffect, useRef, useState } from "react";
import api from "../api/axios";
import { buscarNonce } from "./verifica/pruebaTrabajo";
import RetoMinero from "./verifica/RetoMinero";
import "../styles/verifica.css";

export const CAPTCHA_ACTIVO = true;

const MOTIVOS = {
    sin_conexion: "Estás sin conexión a internet. Por seguridad, resuelve este reto.",
    navegador_nuevo: "Es la primera vez que entras desde este navegador (o estás en una ventana de incógnito). Por seguridad, resuelve este reto.",
    sospecha: "Necesitamos confirmar que eres una persona.",
};
const MINIMO_RUEDITA_MS = 700;

function calcularPrueba(semilla, dificultad) {
    return new Promise((resolver, rechazar) => {
        if (typeof Worker !== "undefined") {
            try {
                const trabajador = new Worker(new URL("./verifica/pruebaTrabajo.worker.js", import.meta.url), { type: "module" });
                trabajador.onmessage = ({ data }) => {
                    trabajador.terminate();
                    if (data.nonce === null) rechazar(new Error("sin-nonce"));
                    else resolver(data.nonce);
                };
                trabajador.onerror = () => {
                    trabajador.terminate();
                    calcularEnPedazos(semilla, dificultad).then(resolver, rechazar);
                };
                trabajador.postMessage({ semilla, dificultad });
                return;
            } catch {
                // sin Worker: se calcula en la página por pedazos
            }
        }
        calcularEnPedazos(semilla, dificultad).then(resolver, rechazar);
    });
}

function calcularEnPedazos(semilla, dificultad) {
    return new Promise((resolver, rechazar) => {
        let desde = 0;
        const paso = () => {
            const nonce = buscarNonce(semilla, dificultad, desde, 20000);
            if (nonce !== null) return resolver(nonce);
            desde += 20000;
            if (desde > 4e9) return rechazar(new Error("sin-nonce"));
            setTimeout(paso, 0);
        };
        paso();
    });
}

function MarcaMantia() {
    return (
        <span className="verifica__marca" aria-hidden="true">
            <svg viewBox="0 0 24 24" width="22" height="22">
                <path d="M12 2 21 7v10l-9 5-9-5V7z" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
                <path d="m7.5 12.5 3 3 6-6.5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            <span className="verifica__marca-texto">
                <strong>MANTIA</strong>
                <small>Verifica</small>
            </span>
        </span>
    );
}

export default function Captcha({ onToken, reiniciar = 0 }) {
    // inicial | verificando | reto | listo | error
    const [estado, setEstado] = useState("inicial");
    const [mensaje, setMensaje] = useState("");
    const [reto, setReto] = useState(null);
    const [enviandoReto, setEnviandoReto] = useState(false);
    const [motivo, setMotivo] = useState("");

    const alToken = useRef(onToken);
    const prueba = useRef(null); // Promise<{ id, nonce }>
    const senales = useRef({ movimientos: 0, teclas: 0, toques: 0, inicio: 0 });
    const vencimiento = useRef(null);

    useEffect(() => {
        alToken.current = onToken;
    });

    // Pide un desafío y empieza a calcular la prueba en segundo plano
    const prepararPrueba = useCallback(() => {
        prueba.current = api.get("/api/verifica/desafio").then(async ({ data }) => ({
            id: data.id,
            nonce: await calcularPrueba(data.semilla, data.dificultad),
        }));
        prueba.current.catch(() => {}); // el error se muestra al marcar la casilla
    }, []);

    const reiniciarTodo = useCallback((texto = "") => {
        clearTimeout(vencimiento.current);
        alToken.current("");
        setReto(null);
        setMensaje(texto);
        setEstado(texto ? "error" : "inicial");
        prepararPrueba();
    }, [prepararPrueba]);

    // Señales de comportamiento en toda la página (solo se cuentan, no se guarda qué se escribe)
    useEffect(() => {
        const s = senales.current;
        s.inicio = performance.now();
        const mover = () => { s.movimientos = Math.min(s.movimientos + 1, 500); };
        const tecla = () => { s.teclas = Math.min(s.teclas + 1, 500); };
        const tocar = () => { s.toques = Math.min(s.toques + 1, 500); };
        window.addEventListener("pointermove", mover, { passive: true });
        window.addEventListener("keydown", tecla);
        window.addEventListener("touchstart", tocar, { passive: true });
        const primera = setTimeout(prepararPrueba, 0);
        return () => {
            clearTimeout(primera);
            clearTimeout(vencimiento.current);
            window.removeEventListener("pointermove", mover);
            window.removeEventListener("keydown", tecla);
            window.removeEventListener("touchstart", tocar);
        };
    }, [prepararPrueba]);

    useEffect(() => {
        if (reiniciar > 0) {
            const t = setTimeout(() => reiniciarTodo(), 0);
            return () => clearTimeout(t);
        }
    }, [reiniciar, reiniciarTodo]);

    const verificado = (data) => {
        setEstado("listo");
        setMensaje("");
        setReto(null);
        alToken.current(data.token);
        // El token vence: antes de que pase, la casilla se desmarca sola
        vencimiento.current = setTimeout(
            () => reiniciarTodo("La verificación venció. Marca la casilla otra vez."),
            Math.max(20, (data.expira_en ?? 120) - 10) * 1000
        );
    };

    const marcar = async () => {
        if (estado === "verificando" || estado === "listo" || estado === "reto") return;
        setEstado("verificando");
        setMensaje("");
        const comienzo = performance.now();
        try {
            if (!prueba.current) prepararPrueba();
            const { id, nonce } = await prueba.current;
            const s = senales.current;
            const { data } = await api.post("/api/verifica/resolver", {
                id,
                nonce: String(nonce),
                senales: {
                    movimientos: s.movimientos,
                    teclas: s.teclas,
                    toques: s.toques,
                    tiempo_ms: Math.round(performance.now() - s.inicio),
                    automatizado: Boolean(navigator.webdriver),
                    pantalla: `${window.screen?.width ?? 0}x${window.screen?.height ?? 0}`,
                    sin_conexion: navigator.onLine === false,
                },
            });
            // La ruedita se ve al menos un momento, para que se note que se verificó
            const espera = MINIMO_RUEDITA_MS - (performance.now() - comienzo);
            if (espera > 0) await new Promise((r) => setTimeout(r, espera));

            prueba.current = null;
            if (data.estado === "reto") {
                setReto(data.reto);
                setMotivo(MOTIVOS[data.motivo] ?? MOTIVOS.sospecha);
                setEstado("reto");
            } else {
                verificado(data);
            }
        } catch (err) {
            prueba.current = null;
            reiniciarTodo(
                err?.response?.data?.message
                ?? (err?.response ? "No pudimos verificarte. Marca la casilla otra vez." : "No hay conexión con el servidor de MANTIA. Intenta de nuevo.")
            );
        }
    };

    const responderReto = async (datos) => {
        setEnviandoReto(true);
        setMensaje("");
        try {
            const { data } = await api.post("/api/verifica/reto", { reto_id: reto.id, ...datos });
            verificado(data);
        } catch (err) {
            reiniciarTodo(err?.response?.data?.message ?? "Esa no era la respuesta. Marca la casilla para intentar con otro reto.");
        } finally {
            setEnviandoReto(false);
        }
    };

    const cambiarReto = async () => {
        setEnviandoReto(true);
        try {
            const { data } = await api.post("/api/verifica/reto/cambiar", { reto_id: reto.id });
            setReto(data.reto);
            setMensaje("");
        } catch (err) {
            reiniciarTodo(err?.response?.data?.message ?? "No se pudo cambiar el reto. Marca la casilla otra vez.");
        } finally {
            setEnviandoReto(false);
        }
    };

    const textos = {
        inicial: "Confirmo que soy una persona",
        verificando: "Verificando…",
        reto: "Un paso más",
        listo: "Verificado",
        error: "Confirmo que soy una persona",
    };

    return (
        <div className={`verifica verifica--${estado}`} style={{ margin: "12px 0" }}>
            <div className="verifica__caja">
                <button
                    type="button"
                    role="checkbox"
                    aria-checked={estado === "listo"}
                    aria-busy={estado === "verificando"}
                    aria-describedby={mensaje ? "verifica-mensaje" : undefined}
                    className="verifica__casilla"
                    onClick={marcar}
                    disabled={estado === "verificando" || estado === "listo"}
                    title={estado === "listo" ? "Ya estás verificado" : "Marca la casilla para verificar que eres una persona"}
                >
                    {estado === "verificando" && <span className="verifica__ruedita" aria-hidden="true" />}
                    {estado === "listo" && <i className="fa-solid fa-check" aria-hidden="true"></i>}
                </button>
                <span className="verifica__texto" aria-live="polite">{textos[estado]}</span>
                <MarcaMantia />
            </div>

            {estado === "reto" && reto && (
                <RetoMinero
                    reto={reto}
                    motivo={motivo}
                    onResponder={responderReto}
                    onCambiar={cambiarReto}
                    deshabilitado={enviandoReto}
                />
            )}

            {mensaje && <p id="verifica-mensaje" className="error-texto" role="alert">{mensaje}</p>}
        </div>
    );
}
