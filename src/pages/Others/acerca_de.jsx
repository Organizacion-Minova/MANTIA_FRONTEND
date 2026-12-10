import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import "../../styles/Components.modules.css";
import "../../styles/grid_content.css";
import { useAuth } from "../../context/AuthContext.jsx";
import AppLayout from "../../components/layout/AppLayout.jsx";
import PublicLayout from "../../components/layout/PublicLayout.jsx";
import PublicBackButton from "../../components/layout/PublicBackButton.jsx";
import { PageWelcome } from "../../components/common/welcome";
import iconAbout from "../../assets/icons/acerca.svg";
import iconAdmin from "../../assets/icons/admin.svg";
import iconBell from "../../assets/icons/campana.svg";
import iconShield from "../../assets/icons/escudo.svg";
import iconGas from "../../assets/icons/gases.svg";
import iconHelp from "../../assets/icons/ayuda.svg";
import iconInspection from "../../assets/icons/inspeccion.svg";
import iconLocation from "../../assets/icons/ubicaciones.svg";
import iconMachines from "../../assets/icons/maquinas.svg";
import iconSend from "../../assets/icons/avion-papel.svg";
import iconTools from "../../assets/icons/herramientas.svg";
import iconView from "../../assets/icons/ver.svg";
import iconDownload from "../../assets/icons/download.svg";
import iconList from "../../assets/icons/lista.svg";
import MisionIcon from "../../assets/icons/mision.svg";
/* ---------- pequeños bloques reutilizables de la página ---------- */

function IconoLocal({ icono, className = "" }) {
    return (
        <span
            aria-hidden="true"
            className={`about-icon-mask ${className}`.trim()}
            style={{
                maskImage: `url("${icono}")`,
                WebkitMaskImage: `url("${icono}")`,
            }}
        />
    );
}

function Circulo({ icono, tamano = "2.75rem" }) {
    return (
        <div
            style={{
                width: tamano,
                height: tamano,
                borderRadius: "50%",
                background: "var(--hover-principal)",
                color: "var(--secundario)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                flexShrink: 0,
            }}
        >
            <IconoLocal icono={icono} />
        </div>
    );
}

function Tarjeta({ icono, titulo, texto }) {
    const [hover, setHover] = useState(false);

    return (
        <div
            className="date"
            onMouseEnter={() => setHover(true)}
            onMouseLeave={() => setHover(false)}
            style={{
                textAlign: "left",
                boxShadow: hover
                    ? "var(--sombra-contenedor-hover)"
                    : "var(--sombra-contenedor)",
                transform: hover
                    ? "translateY(-0.25rem)"
                    : "translateY(0)",
                transition:
                    "box-shadow .25s ease, transform .25s ease",
            }}
        >
            <Circulo icono={icono} />

            <br />

            <h3>{titulo}</h3>

            <br />

            <p style={{ color: "var(--texto2)" }}>
                {texto}
            </p>
        </div>
    );
}

function FilaContacto({ icono, titulo, texto }) {
    return (
        <div
            className="contact-row"
            style={{
                display: "flex",
                alignItems: "center",
                gap: "0.9rem",
                padding: "0.85rem 0",
            }}
        >
            <Circulo
                icono={icono}
                tamano="2.5rem"
            />

            <div>
                <strong
                    style={{
                        display: "block",
                        color: "var(--texto)",
                    }}
                >
                    {titulo}
                </strong>

                <span style={{ color: "var(--texto2)" }}>
                    {texto}
                </span>
            </div>
        </div>
    );
}

/* ---------------------------- contenido ---------------------------- */

const valores = [
    {
        icono: iconMachines,
        titulo: "¿Qué es MANTIA?",
        texto:
            "Un sistema de mantenimiento e inventario de activos para el sector minero: máquinas, equipos, herramientas y ubicaciones controlados desde un solo lugar.",
    },
    {
        icono: MisionIcon,
        titulo: "Misión",
        texto:
            "Optimizar el mantenimiento preventivo y correctivo y el control de repuestos y herramientas, reduciendo tiempos de parada y facilitando decisiones.",
    },
    {
        icono: iconView,
        titulo: "Visión",
        texto:
            "Ser una herramienta de referencia para la digitalización del mantenimiento industrial y minero en pequeñas y medianas empresas del país.",
    },
    {
        icono: iconShield,
        titulo: "Seguridad y roles",
        texto:
            "Manejo de roles de usuario y monitoreo de protocolos, con trazabilidad sobre cada acción realizada dentro de la plataforma.",
    },
];

const funciones = [
    { icono: iconTools, titulo: "Herramientas", texto: "Inventario por condición y aviso de stock bajo." },
    { icono: iconMachines, titulo: "Máquinas y equipos", texto: "Hoja de vida, estado, ubicación y ficha técnica." },
    { icono: iconInspection, titulo: "Inspecciones", texto: "Preoperacionales y uso diario con firma." },
    { icono: iconGas, titulo: "Medición de gases", texto: "Registro diario y alerta si un gas sale de rango." },
    { icono: iconBell, titulo: "Alertas", texto: "Avisos según el rol de cada persona." },
    { icono: iconDownload, titulo: "Reportes", texto: "Exporta a PDF y Excel cuando lo necesites." },
];

/* ----------------------- equipo de desarrollo ----------------------- */

const equipoDesarrollo = [
    {
        nombre: "Santiago Garzon",
        rol: "Frontend",
        imagen: "/santiago-garzon.jpg",
    },
    {
        nombre: "Kevin Castiblanco",
        rol: "Backend",
        imagen: "/kevin-castiblanco.jpg",
    },
    {
        nombre: "leonardo cuta",
        rol: "Frontend",
        imagen: "/leonardo-cuta.jpg",
    },
    {
        nombre: "Sebastian bohorquez",
        rol: "Base de datos",
        imagen: "/sebastian-bohorquez.jpg",
    },
        {
        nombre: "daniela rojas",
        rol: "Frontend",
        imagen: "/daniela-rojas.jpg",
    },
];

/* ---------------------------- componente ---------------------------- */

function ContenidoAcerca({ isAuthenticated }) {
    const location = useLocation();
    const returnTo = `${location.pathname}${location.search}${location.hash}`;

    return (
        <div className={`public-page about-grid${isAuthenticated ? " about-grid-authenticated" : ""}`}>
             
            
            <section className="about-intro">
                        
                 {!isAuthenticated && (
                <div className="mt-legal__ruta">
                     <PublicBackButton />
                    <span aria-hidden="true">/</span>
                    <span>Acerca de</span>
                </div>
            )}
            <PageWelcome
                titulo="Acerca de MANTIA"
                descripcion="Proyecto formativo para la mina SENA, Centro Nacional Minero"
                mostrarHistorial={isAuthenticated}
            />
            </section>

            {/* ================= POR QUÉ EXISTE ================= */}

            <section className="about-reason">
                <h2>¿Por qué existe MANTIA?</h2>
                <p>
                    Las operaciones mineras dependen de maquinaria pesada y
                    herramientas críticas: un daño no previsto o un repuesto
                    agotado pueden detener una línea completa. MANTIA
                    centraliza el registro y seguimiento de esos activos para
                    anticipar fallas y mantener la trazabilidad de cada
                    ubicación, equipo y herramienta.
                </p>
            </section>

            {/* ================= VALORES ================= */}

            <section className="about-values">
                {valores.map((v) => (
                    <Tarjeta
                        key={v.titulo}
                        icono={v.icono}
                        titulo={v.titulo}
                        texto={v.texto}
                    />
                ))}
            </section>

            {/* ================= EQUIPO SENA ================= */}
            {/* Tabla con nombres y fotos: solo visible con sesión iniciada */}

            {isAuthenticated && (
                <div
                    className="date about-team"
                    style={{
                        textAlign: "left",
                        width: "100%",
                        boxShadow:
                            "var(--sombra-contenedor)",
                    }}
                >
                    <h3>
                        <IconoLocal icono={iconAdmin} className="about-icon-inline" />{" "}
                        Equipo SENA
                    </h3>

                    <br />

                    <p
                        style={{
                            color: "var(--texto2)",
                            fontSize: "1rem",
                        }}
                    >
                        Proyecto formativo desarrollado por aprendices
                        de Análisis y Desarrollo de Software del Centro
                        Nacional Minero, SENA - Sogamoso, Boyacá.
                    </p>

                    <br />

                    {/* ================= TABLA ================= */}

                    <div className="table-responsive">
                        <table
                            className="table"
                        >
                            <thead>
                                <tr
                                    
                                >
                                    <th
                                    >
                                        Integrante
                                    </th>

                                    <th
                                    >
                                        Rol
                                    </th>
                                </tr>
                            </thead>

                            <tbody
                                
                            >
                                {equipoDesarrollo.map(
                                    (persona) => (
                                        <tr
                                            key={
                                                persona.nombre
                                            }
                                        >
                                            <td
                                            >
                                                <div
                                                    className="about-team-member"
                                                >
                                                    <img
                                                        src={
                                                            persona.imagen
                                                        }
                                                        alt={`Avatar de ${persona.nombre}`}
                                                        style={{
                                                            width: "3.5rem",
                                                            height: "3.5rem",
                                                            borderRadius:
                                                                "50%",
                                                            objectFit:
                                                                "cover",
                                                            flexShrink: 0,
                                                            border:
                                                                "0.15rem solid var(--principal)",
                                                        }}
                                                    />

                                                    <strong
                                                    >
                                                        {
                                                            persona.nombre
                                                        }
                                                    </strong>
                                                </div>
                                            </td>

                                            <td
                                            >
                                                {persona.rol}
                                            </td>
                                        </tr>
                                    )
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}

                {/* ================= CONTACTO ================= */}

                <div
                    className="date about-contact"
                    style={{
                        textAlign: "left",
                        width: "100%",
                        boxShadow:
                            "var(--sombra-contenedor)",
                    }}
                >
                    <h3>
                        <IconoLocal icono={iconAbout} className="about-icon-inline" />{" "}
                        Contáctanos
                    </h3>

                    <br />

                    <FilaContacto
                        icono={iconSend}
                        titulo="Correo"
                        texto="MantiaCM@gmail.com"
                    />

                    {/* <FilaContacto
                        icono="fa-solid fa-phone"
                        titulo="Mesa de ayuda"
                        texto="320 5783729 (SENA)"
                    /> */}

                    <FilaContacto
                        icono={iconLocation}
                        titulo="Ubicación"
                        texto="Centro Nacional Minero, Sogamoso, Boyacá"
                    />
                </div>

            {/* ================= QUÉ PUEDES HACER ================= */}

                <div
                    className="date about-tech"
                    style={{ textAlign: "left", width: "100%", boxShadow: "var(--sombra-contenedor)" }}
                >
                    <h3>
                        <IconoLocal icono={iconList} className="about-icon-inline" />{" "}
                        Qué puedes hacer en MANTIA
                    </h3>
                    <ul className="about-funciones">
                        {funciones.map((f) => (
                            <li key={f.titulo}>
                                <Circulo icono={f.icono} tamano="2.25rem" />
                                <div>
                                    <strong>{f.titulo}</strong>
                                    <span>{f.texto}</span>
                                </div>
                            </li>
                        ))}
                    </ul>
                </div>

            {/* ================= BOTONES ================= */}

                <div className="btn-container about-actions">

                {/* <a href="mailto:mantiadso@gmail.com" className="btn-azul">
        <i className="fa-solid fa-envelope"></i>
        Escríbenos
            </a> */}

                <Link
                    to="/help"
                    state={!isAuthenticated ? { returnTo } : undefined}
                >
                    <button className="btn-2" title="ir a ayuda">
                        <IconoLocal icono={iconHelp} className="about-icon-inline" />
                        Ir a Ayuda
                    </button>
                </Link>

            </div>

        </div>
    );
}

function AcercaDe() {
    const { isAuthenticated } = useAuth();

    if (!isAuthenticated) {
        return (
            <PublicLayout>
                
                <ContenidoAcerca isAuthenticated={false} />
            </PublicLayout>
        );
    }

    return (
        <AppLayout>
            <ContenidoAcerca isAuthenticated />
        </AppLayout>
    );
}

export default AcercaDe;