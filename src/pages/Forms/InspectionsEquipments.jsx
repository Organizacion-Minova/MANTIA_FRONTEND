import { useEffect, useState } from "react";
import { useAuth } from "../../context/AuthContext.jsx";
import { BotonAccion, BotonLink } from "../../components/common/Button";
import { PageWelcome, Searcher } from "../../components/common/welcome";
import { Select } from "../../components/common/forms";
import SkeletonTable from "../../components/common/skeletons/SkeletonTable";
import { usePaginacion, Paginacion } from "../../components/common/Paginacion";
import { useSearch } from "../../hooks/useSearch";
import { GetInspectionOverviewEquipment } from "../../api/Equipmentsapi";
import verIcono  from "../../assets/icons/ver.svg";
import verIconoDark from "../../assets/icons/ver2.svg";
import reestablecerFiltrosIcon from "../../assets/icons/reestablecerFiltros.svg";

export default function InspeccionesEquipos() {
    const [equipos, setEquipos] = useState([]);
    const [cargando, setCargando] = useState(true);
    const [error, setError] = useState(false);
    const [estado, setEstado] = useState("");
    // Armar el formato es de quien puede editar inspecciones (Mantenimiento, SST, Jefe de mina)
    const { tienePermiso } = useAuth();
    const puedeArmar = tienePermiso("inspection.update");

    useEffect(() => {
        GetInspectionOverviewEquipment()
            .then((data) => setEquipos(Array.isArray(data) ? data : []))
            .catch((err) => {
                console.error("Error al cargar los equipos:", err);
                setError(true);
            })
            .finally(() => setCargando(false));
    }, []);

    const filtrados = equipos.filter((e) =>
        estado === "" ? true : estado === "con" ? e.has_format : !e.has_format
    );

    const { busqueda, setBusqueda, itemsFiltrados } = useSearch(filtrados, ["name", "code"]);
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
                        titulo="INSPECCIÓNES DE EQUIPOS"
                        descripcion="Entra a un equipo para llenar su formato o, si aún no lo tiene, armarlo."
                        mostrarHistorial={true}
                    />
                }
                columns={4}
                label="Cargando formatos de equipos"
            />
        );
    }
    if (error) return <p>No se pudieron cargar los equipos.</p>;

    return (
        <div className="list-grid">
            <header className="bienvenida">
                <PageWelcome
                    titulo="INSPECCIÓNES DE EQUIPOS"
                    descripcion="Entra a un equipo para llenar su formato o, si aún no lo tiene, armarlo."
                    mostrarHistorial={true}
                />
                <Searcher
                    value={busqueda}
                    onChange={(e) => setBusqueda(e.target.value)}
                    elementosPorPagina={elementosPorPagina}
                    setElementosPorPagina={setElementosPorPagina}
                    placeholder="Buscar por nombre o código"
                    filtrosAdicionales={
                        <>
                            <Select
                                label="Estado del formato"
                                id="filtro-estado"
                                name="filtro-estado"
                                value={estado}
                                onChange={(e) => setEstado(e.target.value)}
                                opciones={[
                                    { valor: "", etiqueta: "Todos" },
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
                            <th>Código</th>
                            <th>Nombre</th>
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
                                        : "No hay equipos registrados"}
                                </td>
                            </tr>
                        ) : (
                            datosPagina.map((e) => (
                                <tr key={e.id}>
                                    <td>{e.code || "—"}</td>
                                    <td>{e.name}</td>
                                    <td>{e.has_format ? "Con formato" : "Sin formato"}</td>
                                    <td>
                                        {!e.has_format && !puedeArmar ? "Todavía sin formato" : (
                                        <BotonLink
                                            link={`/equipment/cardequipment/${e.id}/inspection`}
                                            clase="btn-editar"
                                            imgDark={verIconoDark}
                                            img={verIcono}
                                            texto={e.has_format ? "Llenar formato" : "Armar formato"}
                                            titulo={e.has_format ? "Llenar formato" : "Armar formato"}
                                        />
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
                <Paginacion paginaActual={paginaActual} totalPaginas={totalPaginas} setPaginaActual={setPaginaActual}
                    totalDatos={itemsFiltrados.length}
                />
            </div>
        </div>
    );
}