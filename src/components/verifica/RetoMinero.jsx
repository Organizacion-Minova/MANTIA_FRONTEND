// Reto con temática minera de MANTIA Verifica (lo genera el backend: RetoMinero.php).
//  - "arrastrar": arrastra el casco a la cabeza del minero (mouse, dedo o flechas del teclado).
//  - "elegir": toca la herramienta que responde la pregunta.
// onResponder(datos) envía la respuesta; onCambiar() pide otro reto.
import { useRef, useState } from "react";

const PASO_TECLADO = 8;

function RetoArrastrar({ reto, onResponder, deshabilitado }) {
    const [pos, setPos] = useState({ x: reto.inicio.x, y: reto.inicio.y });
    const [arrastrando, setArrastrando] = useState(false);
    const escenaRef = useRef(null);
    const trayectoria = useRef([]);
    const inicio = useRef(0);

    const anotar = (x, y) => {
        const t = Math.round(performance.now() - inicio.current);
        const lista = trayectoria.current;
        const ultimo = lista[lista.length - 1];
        if (!ultimo || t - ultimo[2] >= 25) lista.push([Math.round(x), Math.round(y), t]);
        if (lista.length > 110) lista.splice(1, 1);
    };

    // Coordenadas de la pantalla -> coordenadas del dibujo (320 x 180)
    const aEscena = (e) => {
        const caja = escenaRef.current.getBoundingClientRect();
        return {
            x: Math.max(0, Math.min(reto.ancho, ((e.clientX - caja.left) / caja.width) * reto.ancho)),
            y: Math.max(0, Math.min(reto.alto, ((e.clientY - caja.top) / caja.height) * reto.alto)),
        };
    };

    const empezar = (e) => {
        if (deshabilitado) return;
        e.preventDefault();
        e.currentTarget.setPointerCapture?.(e.pointerId);
        if (!trayectoria.current.length) inicio.current = performance.now();
        setArrastrando(true);
        const p = aEscena(e);
        anotar(p.x, p.y);
    };

    const mover = (e) => {
        if (!arrastrando) return;
        const p = aEscena(e);
        setPos(p);
        anotar(p.x, p.y);
    };

    const soltar = (e) => {
        if (!arrastrando) return;
        setArrastrando(false);
        const p = aEscena(e);
        anotar(p.x, p.y);
        onResponder({ x: p.x, y: p.y, trayectoria: trayectoria.current });
    };

    // Alternativa con teclado: flechas para mover, Enter para soltar
    const teclear = (e) => {
        if (deshabilitado) return;
        const mov = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
        if (mov) {
            e.preventDefault();
            if (!trayectoria.current.length) {
                inicio.current = performance.now();
                anotar(pos.x, pos.y);
            }
            const p = {
                x: Math.max(0, Math.min(reto.ancho, pos.x + mov[0] * PASO_TECLADO)),
                y: Math.max(0, Math.min(reto.alto, pos.y + mov[1] * PASO_TECLADO)),
            };
            setPos(p);
            anotar(p.x, p.y);
        } else if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            anotar(pos.x, pos.y);
            onResponder({ x: pos.x, y: pos.y, trayectoria: trayectoria.current });
        }
    };

    return (
        <>
            <p className="form-help-text verifica__pregunta">Arrastra el casco a la cabeza del minero.</p>
            <div className="verifica__escena" ref={escenaRef} style={{ aspectRatio: `${reto.ancho} / ${reto.alto}` }}>
                <img src={reto.escena} alt="Túnel de la mina con un minero sin casco" draggable={false} />
                <img
                    src={reto.casco}
                    alt="Casco"
                    role="button"
                    tabIndex={0}
                    aria-label="Casco: arrástralo a la cabeza del minero, o muévelo con las flechas y suéltalo con Enter"
                    draggable={false}
                    className={"verifica__casco" + (arrastrando ? " is-arrastrando" : "")}
                    style={{ left: `${(pos.x / reto.ancho) * 100}%`, top: `${(pos.y / reto.alto) * 100}%` }}
                    onPointerDown={empezar}
                    onPointerMove={mover}
                    onPointerUp={soltar}
                    onPointerCancel={() => setArrastrando(false)}
                    onKeyDown={teclear}
                />
            </div>
        </>
    );
}

function RetoElegir({ reto, onResponder, deshabilitado }) {
    return (
        <>
            <p className="form-help-text verifica__pregunta">{reto.pregunta}</p>
            <div className="verifica__opciones" role="group" aria-label={reto.pregunta}>
                {reto.opciones.map((o, i) => (
                    <button
                        key={o.id}
                        type="button"
                        className="verifica__opcion"
                        disabled={deshabilitado}
                        onClick={() => onResponder({ opcion: o.id })}
                        aria-label={`Opción ${i + 1}`}
                    >
                        <img src={o.imagen} alt="" width={64} height={64} draggable={false} />
                    </button>
                ))}
            </div>
        </>
    );
}

export default function RetoMinero({ reto, motivo, onResponder, onCambiar, deshabilitado }) {
    return (
        <div className="verifica__reto">
            <p className="form-help-text verifica__motivo">
                <i className="fa-solid fa-shield-halved" aria-hidden="true"></i> {motivo}
            </p>
            {reto.tipo === "arrastrar"
                ? <RetoArrastrar key={reto.id} reto={reto} onResponder={onResponder} deshabilitado={deshabilitado} />
                : <RetoElegir reto={reto} onResponder={onResponder} deshabilitado={deshabilitado} />}
            <button type="button" className="verifica__otro" onClick={onCambiar} disabled={deshabilitado}>
                <i className="fa-solid fa-rotate-right" aria-hidden="true"></i> Otro reto
            </button>
        </div>
    );
}
