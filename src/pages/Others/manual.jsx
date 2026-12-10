// Manual de usuario por secciones. El servidor decide qué secciones, pasos e imágenes recibe cada rol.
import { useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
import { Link, Navigate, useSearchParams } from "react-router-dom";
import AppLayout from "../../components/layout/AppLayout.jsx";
import PublicLayout from "../../components/layout/PublicLayout.jsx";
import "../../styles/grid_content.css";
import "../../styles/manual.css";
import { useAuth } from "../../context/AuthContext.jsx";
import { useToast } from "../../context/ToastContext.jsx";
import { PageWelcome, Searcher } from "../../components/common/welcome";
import { BotonAccion } from "../../components/common/Button";
import reestablecerFiltrosIcon from "../../assets/icons/reestablecerFiltros.svg";
import { getManual, getImagenManual, descargarManualPdf } from "../../api/manual";
import { crearBuscador, fragmento } from "../../utils/busquedaInteligente";

// "**texto**" -> negrita
function TextoManual({ texto }) {
    return texto.split("**").map((parte, i) => (i % 2 ? <strong key={i}>{parte}</strong> : parte));
}

// Texto corrido de una sección (párrafos, pasos, listas y tablas)
function cuerpoDeSeccion(seccion) {
    const partes = [];
    seccion.bloques.forEach((b) => {
        if (b.tipo === "subtitulo") return;
        if (b.texto) partes.push(b.texto);
        if (b.items) partes.push(...b.items);
        if (b.filas) partes.push(...b.filas.flat());
    });
    return partes.join(" ").replaceAll("**", "");
}

// Dónde pesa más cada palabra: título > ruta, botones y subtítulos > capítulo > texto
const camposDeSeccion = (p) => [
    { texto: p.titulo, peso: 10 },
    { texto: [p.ruta, ...(p.acciones ?? []), ...p.bloques.filter((b) => b.tipo === "subtitulo").map((b) => b.texto)].join(" "), peso: 5 },
    { texto: p.tituloCapitulo, peso: 4 },
    { texto: cuerpoDeSeccion(p), peso: 1 },
];

// Partes de una sección que se pueden señalar: cada paso, elemento de lista, párrafo o fila de tabla
function partesDeSeccion(seccion) {
    const partes = [];
    seccion.bloques.forEach((b, i) => {
        if (b.items) b.items.forEach((item, j) => partes.push({ clave: `${i}-${j}`, texto: item.replaceAll("**", "") }));
        else if (b.filas) b.filas.forEach((fila, j) => partes.push({ clave: `${i}-${j}`, texto: fila.join(" ") }));
        else if (b.tipo === "parrafo") partes.push({ clave: `${i}`, texto: b.texto.replaceAll("**", "") });
    });
    return partes;
}

// El paso de la sección que mejor responde la búsqueda ("Para crear una máquina diligencie...")
function mejorParte(seccion, consulta) {
    const partes = partesDeSeccion(seccion);
    if (!consulta || partes.length === 0) return null;
    const r = crearBuscador(partes, (x) => [{ texto: x.texto, peso: 1 }])(consulta);
    if (!r || r.parcial || r.resultados.length === 0) return null;
    return r.resultados[0].doc;
}

// "10.2", "6" o "A" llevan directo a esa sección
const NUMERO_SECCION = /^\s*(?:secci[oó]n\s+|cap[ií]tulo\s+)?([a-b]|\d{1,2}(?:\.\d{1,2})?)\.?\s*$/i;

function ImagenManual({ imagen, onAmpliar }) {
    const [url, setUrl] = useState(null);
    const [error, setError] = useState(false);

    useEffect(() => {
        let activo = true;
        let creada = null;

        getImagenManual(imagen.archivo)
            .then((blob) => {
                if (!activo) return;
                creada = URL.createObjectURL(blob);
                setUrl(creada);
            })
            .catch(() => activo && setError(true));

        return () => {
            activo = false;
            if (creada) URL.revokeObjectURL(creada);
        };
    }, [imagen.archivo]);

    if (error) return <p className="manual-imagen-error" role="alert">No se pudo cargar la imagen.</p>;

    return (
        <button
            type="button"
            className="manual-imagen"
            style={{ aspectRatio: `${imagen.ancho} / ${imagen.alto}` }}
            onClick={() => url && onAmpliar({ url, alt: imagen.alt })}
            title="Ampliar imagen"
            aria-label={`Ampliar: ${imagen.alt}`}
        >
            {url && <img src={url} alt={imagen.alt} />}
        </button>
    );
}

// clave: posición del bloque; destacado: la parte que responde la búsqueda
function Bloque({ bloque, onAmpliar, clave, destacado }) {
    const marca = (k) => (k === destacado ? { className: "manual-destacado", "data-parte": k } : { "data-parte": k });
    if (bloque.tipo === "subtitulo") return <h3>{bloque.texto}</h3>;
    if (bloque.tipo === "parrafo") return <p {...marca(`${clave}`)}><TextoManual texto={bloque.texto} /></p>;
    if (bloque.tipo === "imagen") return <ImagenManual imagen={bloque} onAmpliar={onAmpliar} />;

    if (bloque.tipo === "pasos" || bloque.tipo === "lista") {
        const Lista = bloque.tipo === "pasos" ? "ol" : "ul";
        return (
            <Lista>
                {bloque.items.map((item, j) => <li key={item} {...marca(`${clave}-${j}`)}><TextoManual texto={item} /></li>)}
            </Lista>
        );
    }

    if (bloque.tipo === "tabla") {
        return (
            <div className="manual-tabla">
                <table>
                    <thead>
                        <tr>{bloque.encabezado.map((celda) => <th key={celda} scope="col">{celda}</th>)}</tr>
                    </thead>
                    <tbody>
                        {bloque.filas.map((fila, j) => (
                            <tr key={fila[0]} {...marca(`${clave}-${j}`)}>{fila.map((celda, i) => <td key={i}>{celda}</td>)}</tr>
                        ))}
                    </tbody>
                </table>
            </div>
        );
    }

    return null;
}

export function ManualContenido() {
    const { isAuthenticated, roles } = useAuth();
    const [parametros, setParametros] = useSearchParams();
    const [manual, setManual] = useState(null);
    const [error, setError] = useState(false);
    const [busqueda, setBusqueda] = useState("");
    const [ampliada, setAmpliada] = useState(null);
    const contenidoRef = useRef(null);
    const buscadorRef = useRef(null);

    // Si cambia la sesión o el rol, se pide de nuevo: el contenido depende de ellos
    const claveAcceso = `${isAuthenticated}-${roles.join("|")}`;

    useEffect(() => {
        let activo = true;
        getManual()
            .then((datos) => { if (activo) { setManual(datos); setError(false); } })
            .catch(() => activo && setError(true));
        return () => { activo = false; };
    }, [claveAcceso]);

    useEffect(() => {
        if (!ampliada) return undefined;
        const cerrar = (e) => e.key === "Escape" && setAmpliada(null);
        window.addEventListener("keydown", cerrar);
        return () => window.removeEventListener("keydown", cerrar);
    }, [ampliada]);

    // Lista plana: cada capítulo con contenido propio y cada una de sus secciones
    const paginas = useMemo(
        () => (manual?.capitulos ?? []).flatMap((c) => [
            ...(c.bloques.length > 0 ? [{ ...c, capitulo: c.id, tituloCapitulo: c.titulo }] : []),
            ...c.secciones.map((s) => ({ ...s, capitulo: c.id, tituloCapitulo: c.titulo })),
        ]),
        [manual]
    );

    const buscar = useMemo(() => crearBuscador(paginas, camposDeSeccion), [paginas]);
    // La búsqueda no frena la escritura aunque el manual sea largo
    const consulta = useDeferredValue(busqueda.trim());

    const hallazgo = useMemo(() => {
        if (!consulta) return null;
        const r = buscar(consulta) ?? { resultados: [], terminos: [], correcciones: [], parcial: false };
        const numero = consulta.match(NUMERO_SECCION)?.[1]?.toUpperCase();
        const directa = numero && paginas.find((p) => p.id === numero);
        if (directa) {
            r.resultados = [{ doc: directa, puntaje: Infinity }, ...r.resultados.filter((x) => x.doc.id !== directa.id)];
            r.parcial = false;
        }
        return r;
    }, [buscar, consulta, paginas]);

    const resultados = hallazgo?.resultados ?? [];
    const terminos = hallazgo?.terminos.length ? hallazgo.terminos : null; // para el fragmento de cada resultado

    const pedida = parametros.get("seccion");
    const actual = paginas.find((p) => p.id === pedida)
        ?? paginas.find((p) => p.capitulo === pedida)
        ?? paginas[0];
    // Pidió una sección que no existe o que su rol no puede ver
    const noDisponible = Boolean(pedida && actual && actual.id !== pedida && actual.capitulo !== pedida);

    // Dentro de la sección abierta, el paso que responde la búsqueda
    const parte = useMemo(
        () => (consulta && actual && resultados.some((r) => r.doc.id === actual.id) ? mejorParte(actual, consulta) : null),
        [consulta, actual, resultados]
    );

    // Al abrir desde la búsqueda se baja hasta ese paso; si no hay, al comienzo de la sección
    const saltar = useRef(false);
    const irAlPaso = () => {
        const destino = parte && contenidoRef.current?.querySelector(`[data-parte="${parte.clave}"]`);
        (destino ?? contenidoRef.current)?.scrollIntoView({ behavior: "smooth", block: destino ? "center" : "start" });
    };
    useEffect(() => {
        if (!saltar.current) return;
        saltar.current = false;
        const espera = setTimeout(irAlPaso, 60);
        return () => clearTimeout(espera);
    });

    const abrir = (id) => {
        saltar.current = true;
        if (id !== actual?.id) setParametros({ seccion: id }, { preventScrollReset: true });
        else irAlPaso();
    };

    const mejor = resultados[0]?.doc.id;

    // Búsqueda automática: al dejar de escribir se abre solo el mejor resultado, sin presionar Enter.
    // Se hace una vez por búsqueda, así luego se puede elegir otro resultado de la lista.
    const [consultaLista, setConsultaLista] = useState("");
    const ultimaAbierta = useRef("");
    useEffect(() => {
        const espera = setTimeout(() => setConsultaLista(busqueda.trim()), 450);
        return () => clearTimeout(espera);
    }, [busqueda]);
    useEffect(() => {
        if (!consultaLista) { ultimaAbierta.current = ""; return; }
        if (!mejor || consulta !== consultaLista || ultimaAbierta.current === consultaLista) return;
        ultimaAbierta.current = consultaLista;
        saltar.current = true;
        setParametros({ seccion: mejor }, { replace: true, preventScrollReset: true });
    }, [consultaLista, consulta, mejor, setParametros]);

    // Enter abre el primer resultado; flecha abajo pasa a la lista
    const teclaBuscador = (e) => {
        if (e.target.id !== "q" || resultados.length === 0) return;
        if (e.key === "Enter") {
            e.preventDefault();
            abrir(mejor);
        } else if (e.key === "ArrowDown") {
            e.preventDefault();
            document.querySelector(".manual-resultado")?.focus();
        }
    };

    // Moverse por la lista de resultados con las flechas
    const teclaResultados = (e) => {
        if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
        const botones = [...e.currentTarget.querySelectorAll(".manual-resultado")];
        const i = botones.indexOf(document.activeElement);
        if (i < 0) return;
        e.preventDefault();
        if (e.key === "ArrowUp" && i === 0) buscadorRef.current?.querySelector("#q")?.focus();
        else botones[Math.min(botones.length - 1, Math.max(0, i + (e.key === "ArrowDown" ? 1 : -1)))]?.focus();
    };

    // Temas para sugerir cuando no hay resultados (solo los que el rol puede ver)
    const temasSugeridos = (manual?.capitulos ?? []).filter((c) => /^\d+$/.test(c.id) && c.id !== "1").slice(0, 8);

    return (
        <>
            <div className="manual-embebido">
                <p className="manual-rol">
                    {isAuthenticated
                        ? `Contenido disponible para tu rol${manual?.rol ? `: ${manual.rol}` : ""}.`
                        : "Guía para conocer MANTIA y entrar al sistema. Inicia sesión para ver el manual de tu rol."}
                </p>
                <div ref={buscadorRef} onKeyDown={teclaBuscador}>
                <Searcher
                    value={busqueda}
                    onChange={(e) => setBusqueda(e.target.value)}
                    placeholder="Buscar en el manual: por ejemplo, crear máquina, contraseña o 10.2"
                    filtrosAdicionales={busqueda && (
                        <BotonAccion
                            clase="btn-borrar"
                            icono={reestablecerFiltrosIcon}
                            texto="Borrar filtros"
                            onClick={() => setBusqueda("")}
                            titulo="Quitar la búsqueda"
                        />
                    )}
                />
                </div>

                {error && <p className="manual-aviso" role="alert">No se pudo cargar el manual. Recarga la página para intentarlo de nuevo.</p>}
                {!manual && !error && <p className="manual-aviso" role="status">Cargando el manual...</p>}

                {manual && actual && (
                    <div className="manual-cuerpo">
                        <nav className="manual-panel manual-indice" aria-label="Secciones del manual">
                            <div className="manual-cabecera">
                                {hallazgo ? `Resultados (${resultados.length})` : "Contenido"}
                            </div>
                            {hallazgo ? (
                                <div className="manual-busqueda" onKeyDown={teclaResultados}>
                                    <p className="manual-vacio" role="status">
                                        {resultados.length === 0
                                            ? <>No encontramos nada para <strong>"{consulta}"</strong>.</>
                                            : hallazgo.parcial
                                                ? "Ninguna sección tiene todas las palabras; estas son las más parecidas."
                                                : `${resultados.length} ${resultados.length === 1 ? "sección encontrada" : "secciones encontradas"}, de la más a la menos relacionada.`}
                                    </p>
                                    {hallazgo.correcciones.length > 0 && (
                                        <p className="manual-vacio">
                                            Buscando como{" "}
                                            {hallazgo.correcciones.map((c, k) => (
                                                <span key={c.original}>{k > 0 && ", "}<strong>{c.corregida}</strong></span>
                                            ))}
                                            {" "}(escribiste {hallazgo.correcciones.map((c) => c.original).join(", ")}).
                                        </p>
                                    )}
                                    {resultados.length === 0 && (
                                        <div className="manual-sugerencias">
                                            <span>Prueba con un tema:</span>
                                            {temasSugeridos.map((c) => (
                                                <button key={c.id} type="button" className="help-suggestion" onClick={() => setBusqueda(c.titulo)}>
                                                    {c.titulo}
                                                </button>
                                            ))}
                                        </div>
                                    )}
                                    <ul className="manual-resultados">
                                        {resultados.map(({ doc }) => (
                                            <li key={doc.id}>
                                                <button
                                                    type="button"
                                                    className={`manual-resultado${actual.id === doc.id ? " activo" : ""}`}
                                                    aria-current={actual.id === doc.id ? "page" : undefined}
                                                    onClick={() => abrir(doc.id)}
                                                >
                                                    <span className="manual-resultado-capitulo">
                                                        {doc.id === doc.capitulo ? "Capítulo" : `Capítulo ${doc.capitulo} · ${doc.tituloCapitulo}`}
                                                    </span>
                                                    <strong>{`${doc.id} ${doc.titulo}`}</strong>
                                                    <span className="manual-resultado-texto">
                                                        {mejorParte(doc, consulta)?.texto ?? fragmento(cuerpoDeSeccion(doc), terminos)}
                                                    </span>
                                                </button>
                                            </li>
                                        ))}
                                    </ul>
                                </div>
                            ) : (
                            <ul>
                                {manual.capitulos.map((c) => {
                                    const secciones = c.secciones;
                                    const abierto = actual.capitulo === c.id;
                                    return (
                                        <li key={c.id}>
                                            <button
                                                type="button"
                                                className={`manual-capitulo${actual.capitulo === c.id ? " activo" : ""}`}
                                                aria-expanded={c.secciones.length > 0 ? abierto : undefined}
                                                aria-current={actual.id === c.id ? "page" : undefined}
                                                onClick={() => abrir(c.id)}
                                            >
                                                <i className={`fa-solid ${c.icono}`} aria-hidden="true"></i>
                                                <span>{c.id}. {c.titulo}</span>
                                                {c.secciones.length > 0 && (
                                                    <i className={`fa-solid fa-chevron-${abierto ? "up" : "down"} manual-flecha`} aria-hidden="true"></i>
                                                )}
                                            </button>
                                            {abierto && secciones.length > 0 && (
                                                <ul>
                                                    {secciones.map((s) => (
                                                        <li key={s.id}>
                                                            <button
                                                                type="button"
                                                                className={`manual-seccion${actual.id === s.id ? " activo" : ""}`}
                                                                aria-current={actual.id === s.id ? "page" : undefined}
                                                                onClick={() => abrir(s.id)}
                                                            >
                                                                {s.id} {s.titulo}
                                                            </button>
                                                        </li>
                                                    ))}
                                                </ul>
                                            )}
                                        </li>
                                    );
                                })}
                            </ul>
                            )}
                        </nav>

                        <article className="manual-panel" ref={contenidoRef} aria-live="polite">
                            <h2 className="manual-cabecera">{actual.id}{/^\d+\.\d/.test(actual.id) ? "" : "."} {actual.titulo}</h2>
                            <div className="manual-contenido">
                                {noDisponible && (
                                    <p className="manual-nota" role="alert">
                                        La sección {pedida} no está disponible para {isAuthenticated ? "tu rol" : "visitantes sin sesión"}.
                                    </p>
                                )}
                                {(actual.ruta || actual.acciones.length > 0) && (
                                    <div className="manual-datos">
                                        {actual.ruta && <span>Ruta: <code>{actual.ruta}</code></span>}
                                        {actual.acciones.length > 0 && (
                                            <span className="manual-permisos">
                                                Tu rol puede:
                                                {actual.acciones.map((a) => <em key={a}>{a}</em>)}
                                            </span>
                                        )}
                                    </div>
                                )}
                                {actual.parcial && (
                                    <p className="manual-nota">
                                        Esta sección muestra solo lo que tu rol puede hacer. Algunos botones de la imagen pueden no estar disponibles para ti.
                                    </p>
                                )}
                                {actual.bloques.map((b, i) => (
                                    <Bloque key={`${actual.id}-${i}`} bloque={b} clave={i} destacado={parte?.clave} onAmpliar={setAmpliada} />
                                ))}
                            </div>
                        </article>
                    </div>
                )}

            </div>

            {ampliada && (
                <div className="manual-visor" role="dialog" aria-modal="true" aria-label={ampliada.alt} onClick={() => setAmpliada(null)}>
                    <button type="button" className="manual-visor-cerrar" aria-label="Cerrar imagen" autoFocus>
                        <i className="fa-solid fa-xmark" aria-hidden="true"></i>
                    </button>
                    <img src={ampliada.url} alt={ampliada.alt} />
                </div>
            )}
        </>
    );
}

// Página del manual: se entra desde el botón "Manual de usuario" de Ayuda
export default function PaginaManual() {
    const { isAuthenticated } = useAuth();
    const { peligro } = useToast();

    const descargar = async () => {
        try {
            await descargarManualPdf();
        } catch {
            peligro("No se pudo descargar el manual. Intenta de nuevo.");
        }
    };
    const Layout = isAuthenticated ? AppLayout : PublicLayout;

    return (
        <Layout>
            <div className={`list-grid manual-pagina${isAuthenticated ? "" : " manual-pagina--publica"}`}>
                <header className="bienvenida">
                    {!isAuthenticated && (
                        <div className="mt-legal__ruta">
                            <Link to="/">Inicio</Link>
                            <span aria-hidden="true">/</span>
                            <Link to="/help">Ayuda</Link>
                            <span aria-hidden="true">/</span>
                            <span>Manual de usuario</span>
                        </div>
                    )}
                    <PageWelcome
                        titulo="Manual de usuario"
                        descripcion="Guía de uso de MANTIA, pantalla por pantalla."
                        mostrarHistorial={isAuthenticated}
                    />
                </header>
                <div className="manual-zona">
                    <ManualContenido />
                </div>
                <div className="btn-container manual-acciones">
                    {isAuthenticated ? (
                        <button type="button" className="btn-2" onClick={descargar} title="Descargar el manual de mi rol en PDF">
                            <i className="fa-regular fa-file-pdf" aria-hidden="true"></i>
                            Exportar PDF
                        </button>
                    ) : (
                        <Link className="btn-2" to="/login" title="Ir a iniciar sesión">
                            <i className="fa-solid fa-right-to-bracket" aria-hidden="true"></i>
                            Iniciar sesión
                        </Link>
                    )}
                    <Link className="btn-2" to="/help" title="Ir al centro de ayuda">
                        <i className="fa-solid fa-circle-question" aria-hidden="true"></i>
                        Ir a Ayuda
                    </Link>
                </div>
            </div>
        </Layout>
    );
}

// La dirección vieja /manual (enlaces guardados, alertas, la IA) lleva a la página nueva
export function RedirigirManual() {
    const [parametros] = useSearchParams();
    const seccion = parametros.get("seccion");
    return <Navigate to={`/help/manual${seccion ? `?seccion=${encodeURIComponent(seccion)}` : ""}`} replace />;
}
