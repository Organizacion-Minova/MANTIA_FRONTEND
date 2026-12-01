// Manual de usuario por secciones. El servidor decide qué secciones, pasos e imágenes recibe cada rol.
import { useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import "../../styles/grid_content.css";
import "../../styles/manual.css";
import { useAuth } from "../../context/AuthContext.jsx";
import { useToast } from "../../context/ToastContext.jsx";
import AppLayout from "../../components/layout/AppLayout.jsx";
import PublicLayout from "../../components/layout/PublicLayout.jsx";
import { PageWelcome, Searcher } from "../../components/common/welcome";
import { Boton, BotonAccion, BotonLink } from "../../components/common/Button";
import reestablecerFiltrosIcon from "../../assets/icons/reestablecerFiltros.svg";
import pdfIcon from "../../assets/icons/pdf.svg";
import pdfIconDark from "../../assets/icons/pdf2.svg";
import { getManual, getImagenManual, descargarManualPdf } from "../../api/manual";

const normalizar = (texto = "") =>
    texto.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");

// "**texto**" -> negrita
function TextoManual({ texto }) {
    return texto.split("**").map((parte, i) => (i % 2 ? <strong key={i}>{parte}</strong> : parte));
}

function textoDeSeccion(seccion) {
    const partes = [seccion.id, seccion.titulo, seccion.ruta ?? ""];
    seccion.bloques.forEach((b) => {
        if (b.texto) partes.push(b.texto);
        if (b.items) partes.push(...b.items);
        if (b.filas) partes.push(...b.filas.flat());
    });
    return normalizar(partes.join(" ").replaceAll("**", ""));
}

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

function Bloque({ bloque, onAmpliar }) {
    if (bloque.tipo === "subtitulo") return <h3>{bloque.texto}</h3>;
    if (bloque.tipo === "parrafo") return <p><TextoManual texto={bloque.texto} /></p>;
    if (bloque.tipo === "imagen") return <ImagenManual imagen={bloque} onAmpliar={onAmpliar} />;

    if (bloque.tipo === "pasos" || bloque.tipo === "lista") {
        const Lista = bloque.tipo === "pasos" ? "ol" : "ul";
        return (
            <Lista>
                {bloque.items.map((item) => <li key={item}><TextoManual texto={item} /></li>)}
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
                        {bloque.filas.map((fila) => (
                            <tr key={fila[0]}>{fila.map((celda, i) => <td key={i}>{celda}</td>)}</tr>
                        ))}
                    </tbody>
                </table>
            </div>
        );
    }

    return null;
}

function Manual() {
    const { isAuthenticated, roles } = useAuth();
    const { peligro } = useToast();
    const Layout = isAuthenticated ? AppLayout : PublicLayout;
    const [parametros, setParametros] = useSearchParams();
    const [manual, setManual] = useState(null);
    const [error, setError] = useState(false);
    const [busqueda, setBusqueda] = useState("");
    const [ampliada, setAmpliada] = useState(null);
    const contenidoRef = useRef(null);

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
            ...(c.bloques.length > 0 ? [{ ...c, capitulo: c.id }] : []),
            ...c.secciones.map((s) => ({ ...s, capitulo: c.id })),
        ]),
        [manual]
    );

    const buscado = normalizar(busqueda.trim());
    const coincide = useMemo(() => {
        if (!buscado) return null;
        const palabras = buscado.split(/\s+/);
        return new Set(
            paginas.filter((p) => {
                const texto = textoDeSeccion(p);
                return palabras.every((w) => texto.includes(w));
            }).map((p) => p.id)
        );
    }, [paginas, buscado]);

    const pedida = parametros.get("seccion");
    const actual = paginas.find((p) => p.id === pedida)
        ?? paginas.find((p) => p.capitulo === pedida)
        ?? paginas[0];
    const indice = actual ? paginas.indexOf(actual) : -1;
    // Pidió una sección que no existe o que su rol no puede ver
    const noDisponible = Boolean(pedida && actual && actual.id !== pedida && actual.capitulo !== pedida);

    const abrir = (id) => {
        setParametros({ seccion: id });
        contenidoRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    };

    const descargar = async () => {
        try {
            await descargarManualPdf();
        } catch {
            peligro("No se pudo descargar el manual. Intenta de nuevo.");
        }
    };

    return (
        <Layout>
            <div className={`list-grid manual-pagina${isAuthenticated ? "" : " manual-pagina--publica"}`}>
                <header className="bienvenida">
                    <PageWelcome
                        titulo="Manual de usuario"
                        descripcion={isAuthenticated
                            ? `Contenido disponible para tu rol${manual?.rol ? `: ${manual.rol}` : ""}.`
                            : "Guía para conocer MANTIA y entrar al sistema. Inicia sesión para ver el manual de tu rol."}
                        mostrarHistorial={isAuthenticated}
                    />
                    <Searcher
                        value={busqueda}
                        onChange={(e) => setBusqueda(e.target.value)}
                        placeholder="Buscar en el manual por módulo, botón o tema"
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
                </header>

                {error && <p className="manual-aviso" role="alert">No se pudo cargar el manual. Recarga la página para intentarlo de nuevo.</p>}
                {!manual && !error && <p className="manual-aviso" role="status">Cargando el manual...</p>}

                {manual && actual && (
                    <div className="manual-cuerpo">
                        <nav className="manual-panel manual-indice" aria-label="Secciones del manual">
                            <div className="manual-cabecera">Contenido</div>
                            {coincide?.size === 0 && <p className="manual-vacio" role="status">No se encontraron resultados.</p>}
                            <ul>
                                {manual.capitulos.map((c) => {
                                    const secciones = c.secciones.filter((s) => !coincide || coincide.has(s.id));
                                    if (coincide && !coincide.has(c.id) && secciones.length === 0) return null;

                                    const abierto = Boolean(coincide) || actual.capitulo === c.id;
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
                                            <span className="manual-acciones">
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
                                    <Bloque key={`${actual.id}-${i}`} bloque={b} onAmpliar={setAmpliada} />
                                ))}
                            </div>
                        </article>
                    </div>
                )}

                {manual && actual && (
                    <div className="btn-container">
                        <BotonAccion
                            clase="btn-2"
                            iconoFa="fa-solid fa-arrow-left"
                            texto="Anterior"
                            titulo="Ir a la sección anterior"
                            disabled={indice <= 0}
                            onClick={() => abrir(paginas[indice - 1].id)}
                        />
                        <BotonAccion
                            clase="btn-azul"
                            iconoFa="fa-solid fa-arrow-right"
                            texto="Siguiente"
                            titulo="Ir a la sección siguiente"
                            disabled={indice >= paginas.length - 1}
                            onClick={() => abrir(paginas[indice + 1].id)}
                        />
                        {isAuthenticated ? (
                            <Boton
                                clase="btn-3"
                                img={pdfIcon}
                                imgDark={pdfIconDark}
                                texto="Exportar PDF"
                                titulo="Descargar el manual de mi rol en PDF"
                                onClick={descargar}
                            />
                        ) : (
                            <BotonLink link="/login" clase="btn-3" texto="Iniciar sesión" titulo="Ir a iniciar sesión" />
                        )}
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
        </Layout>
    );
}

export default Manual;
