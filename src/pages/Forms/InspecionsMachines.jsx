import { useEffect, useState } from "react";
import { useAuth } from "../../context/AuthContext.jsx";
import { BotonAccion, BotonLink } from "../../components/common/Button";
import { PageWelcome, Searcher } from "../../components/common/welcome";
import { Select } from "../../components/common/forms";
import SkeletonTable from "../../components/common/skeletons/SkeletonTable";
import { usePaginacion, Paginacion } from "../../components/common/Paginacion";
import { useSearch } from "../../hooks/useSearch";
import { GetInspectionOverviewMachines } from "../../api/machinesapi";
import { TIPOS, rutaForm } from "../../components/common/Formarchine";
import verIcono  from "../../assets/icons/ver.svg";
import verIconoDark from "../../assets/icons/ver2.svg";
import reestablecerFiltrosIcon from "../../assets/icons/reestablecerFiltros.svg";

export default function InspeccionesMaquinas({ kind = "inspection" }) {
    const [maquinas, setMaquinas] = useState([]);
    const [cargando, setCargando] = useState(true);
    const [error, setError] = useState(false);
    const [estado, setEstado] = useState("");
    const tipo = TIPOS[kind];
    // Armar el formato es de quien puede editar inspecciones (Mantenimiento, SST, Jefe de mina)
    const { tienePermiso } = useAuth();
    const puedeArmar = tienePermiso("inspection.update");
    const puedeLlenar = tienePermiso("inspection.create");

    useEffect(() => {
        GetInspectionOverviewMachines()
            .then((data) => setMaquinas(Array.isArray(data) ? data : []))
            .catch((err) => {
                console.error("Error al cargar las máquinas:", err);
                setError(true);
            })
            .finally(() => setCargando(false));
    }, []);

    const filtradas = maquinas.filter((m) =>
        estado === "" ? true : estado === "con" ? m.has_format : !m.has_format
    );

    const { busqueda, setBusqueda, itemsFiltrados } = useSearch(filtradas, ["name", "category"]);
    const hayFiltros = busqueda.trim() !== "" || estado !== "";

    const handleBorrarFiltros = () => {
        setBusqueda("");
        setEstado("");
        setPaginaActual(1);
    };
    const { datosPagina, paginaActual, totalPaginas, setPaginaActual, elementosPorPagina, setElementosPorPagina } = usePaginacion(itemsFiltrados, 10);

    useEffect(() => {
        setPaginaActual(1);
    }, [busqueda, estado, setPaginaActual]);

    if (cargando) {
        return (
            <SkeletonTable
                header={
                    <PageWelcome
                        titulo={`${tipo.titulo.toUpperCase()} DE MÁQUINAS`}
                        descripcion="Entra a una máquina para llenar el formato o, si su categoría aún no tiene formato, armarlo."
                        mostrarHistorial={true}
                    />
                }
                columns={4}
                label={`Cargando formatos de ${tipo.titulo.toLowerCase()} de máquinas`}
            />
        );
    }
    if (error) return <p>No se pudieron cargar las máquinas.</p>;

    return (
        <div className="list-grid">
            <header className="bienvenida">
                <PageWelcome
                    titulo={`${tipo.titulo.toUpperCase()} DE MÁQUINAS`}
                    descripcion="Entra a una máquina para llenar el formato o, si su categoría aún no tiene formato, armarlo."
                    mostrarHistorial={true}
                />
                <Searcher
                    value={busqueda}
                    onChange={(e) => setBusqueda(e.target.value)}
                    elementosPorPagina={elementosPorPagina}
                    setElementosPorPagina={setElementosPorPagina}
                    placeholder="Buscar por nombre o categoría"
                    filtrosAdicionales={
                        <>
                            <Select
                                label="Estado del formato"
                                id="filtro-estado"
                                name="filtro-estado"
                                value={estado}
                                onChange={(e) => setEstado(e.target.value)}
                                opciones={[
                                    { valor: "", etiqueta: "Todas" },
                                    { valor: "con", etiqueta: "Con formato" },
                                    { valor: "sin", etiqueta: "Sin formato" },
                                ]}
                            />
                            {hayFiltros && (
                                <BotonAccion
                                    clase="btn-borrar"
                                    icono={reestablecerFiltrosIcon}
                                    texto="Borrar filtros"
                                    onClick={handleBorrarFiltros}
                                    titulo="Quitar la búsqueda y los filtros"
                                />
                            )}
                        </>
                    }
                />
            </header>

            <div className="table-responsive">
                <table className="table">
                    <thead>
                        <tr>
                            <th>Máquina</th>
                            <th>Categoría</th>
                            <th>Formato</th>
                            <th>Acciones</th>
                        </tr>
                    </thead>
                    <tbody>
                        {datosPagina.length === 0 ? (
                            <tr>
                                <td colSpan="4" style={{ textAlign: "center" }}>
                                    {hayFiltros
                                        ? "No se encontraron resultados para tu búsqueda o filtros"
                                        : "No hay máquinas registradas"}
                                </td>
                            </tr>
                        ) : (
                            datosPagina.map((m) => (
                                <tr key={m.id}>
                                    <td>{m.name}</td>
                                    <td>{m.category || "Sin categoría"}</td>
                                    <td>{m.category ? (m.has_format ? "Con formato" : "Sin formato") : "—"}</td>
                                    <td>
                                        {m.category && ((m.has_format && !puedeLlenar) || (!m.has_format && !puedeArmar)) ? (
                                            m.has_format ? "—" : "Todavía sin formato"
                                        ) : m.category ? (
                                            <BotonLink
                                                link={rutaForm(m.id, kind, "/complete")}
                                                clase="btn-editar"
                                                imgDark={verIconoDark}
                                                img={verIcono}
                                                texto={m.has_format ? "Llenar formato" : "Armar formato"}
                                                titulo={m.has_format ? "Llenar formato" : "Armar formato"}
                                            />
                                        ) : (
                                            "Asígnale una categoría"
                                        )}
                                    </td>
                                </tr>
                            ))
                        )}
                    </tbody>
                </table>
            </div>

            <div className="btn-container-page">
                <div className="btn-container"></div>
                <Paginacion 
                    paginaActual={paginaActual} 
                    totalPaginas={totalPaginas} 
                    setPaginaActual={setPaginaActual} 
                    totalDatos={itemsFiltrados.length}
                />
            </div>
        </div>
    );
}