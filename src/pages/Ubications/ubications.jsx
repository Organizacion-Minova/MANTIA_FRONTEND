import { useState, useEffect, useMemo } from "react";
import { Boton, BotonAccion, BotonLink } from "../../components/common/Button";
import { PageWelcome, Searcher } from "../../components/common/welcome";
import { Form, Text, Textarea, Select } from "../../components/common/forms";
import { obtenerUbicaciones, guardarUbicacion, actualizarUbicacion, eliminarUbicacion } from "../../api/location";
import { useSearch } from "../../hooks/useSearch";
import SkeletonTable from "../../components/common/skeletons/SkeletonTable";
import { usePaginacion, Paginacion } from "../../components/common/Paginacion";
import { validarGroserias } from "../../components/common/Validations";
import { useToast } from "../../context/ToastContext";
import { useConfirm } from "../../context/ConfirmContext.jsx";
import { useAuth } from "../../context/AuthContext.jsx";
import editarIcono from "../../assets/icons/editar.svg";
import editarIconoDark from "../../assets/icons/editar-2.svg";
import borrarIcono from "../../assets/icons/borrar.svg";
import agregarIcon from "../../assets/icons/agregar.svg";
import listaIcon from "../../assets/icons/lista.svg";
import reestablecerFiltrosIcon from "../../assets/icons/reestablecerFiltros.svg";
import verIcono from "../../assets/icons/ver.svg";
import verIconoDark from "../../assets/icons/ver2.svg";


const opciones_estado = [
    { valor: "active", etiqueta: "Activo" },
    { valor: "inactive", etiqueta: "Inactivo" }
];

const etiqueta_estado = { active: "Activo", inactive: "Inactivo" };

const obtenerMensajeError = (err, porDefecto) => {
    const errores = err.response?.data?.errors;
    return (errores && Object.values(errores)[0]?.[0]) || err.response?.data?.message || porDefecto;
};

const validar = ({ nombre, descripcion, categoria }) => {
    if (!nombre) return "El nombre es obligatorio.";
    if (nombre.length > 100) return "El nombre no puede superar los 100 caracteres.";
    if (!categoria) return "La categoría es obligatoria.";
    if (!descripcion) return "La descripción es obligatoria.";
    if (descripcion.length > 5000) return "La descripción no puede superar los 5000 caracteres.";
    const erroresGroserias = validarGroserias({ 
        name: nombre, 
        description: descripcion 
    });
    if (erroresGroserias.name) return erroresGroserias.name;
    if (erroresGroserias.description) return erroresGroserias.description;
    return null;
};

const obtenerClaveBorrador = (usuarioId) => `mantia_borrador_ubicaciones_${usuarioId}`;

const obtenerBorrador = (usuarioId) => {
    if (!usuarioId) return null;

    try {
        const borrador = sessionStorage.getItem(obtenerClaveBorrador(usuarioId));
        return borrador ? JSON.parse(borrador) : null;
    } catch (error) {
        console.error("Error al recuperar el borrador de ubicaciones:", error);
        return null;
    }
};

const eliminarBorrador = (usuarioId) => {
    if (!usuarioId) return;
    sessionStorage.removeItem(obtenerClaveBorrador(usuarioId));
};

function Formulario({ onCancel, onSuccess, categorias, ubicacionEditar = null, usuarioId }) {
    const isEditing = Boolean(ubicacionEditar);
    const [borradorInicial] = useState(() => isEditing ? null : obtenerBorrador(usuarioId));
    const [formData, setFormData] = useState(() => ({
        nombre: borradorInicial?.nombre ?? (ubicacionEditar ? ubicacionEditar.name : ''),
        descripcion: borradorInicial?.descripcion ?? (ubicacionEditar?.description ?? ''),
        categoria: borradorInicial?.categoria ?? (ubicacionEditar ? ubicacionEditar.location_category_id : ''),
        estado: ubicacionEditar ? ubicacionEditar.status : 'active'
    }));

    const [cargando, setCargando] = useState(false);
    const [error, setError] = useState(null); // error del servidor al guardar
    const { advertencia } = useToast(); 
    const pedirConfirmacion = useConfirm();
    const hayDatosIngresados = [formData.nombre, formData.descripcion, formData.categoria]
        .some(valor => String(valor ?? "").trim() !== "");

    useEffect(() => {
        if (isEditing || !usuarioId) return;

        try {
            sessionStorage.setItem(obtenerClaveBorrador(usuarioId), JSON.stringify({
                nombre: formData.nombre,
                descripcion: formData.descripcion,
                categoria: formData.categoria,
            }));
        } catch (error) {
            console.error("Error al guardar el borrador de ubicaciones:", error);
        }
    }, [isEditing, usuarioId, formData.nombre, formData.descripcion, formData.categoria]);

    const opcionesCategoria = [
        { valor: "", etiqueta: "Seleccione una categoría" },
        ...categorias
            .filter(cat => cat.status === 'active' || cat.id === ubicacionEditar?.location_category_id)
            .map(cat => ({ valor: cat.id, etiqueta: cat.status === 'active' ? cat.name : `${cat.name} (Inactiva)` }))
    ];

    const handleChange = (e) => {
        setFormData({
            ...formData,
            [e.target.name]: e.target.value
        });
    };

    const handleSubmit = async (e) => {
        if (e && e.preventDefault) e.preventDefault();
        const datos = { ...formData, nombre: formData.nombre.trim(), descripcion: formData.descripcion.trim() };
        const errorValidacion = validar(datos);
        if (errorValidacion) {
            advertencia(errorValidacion, "Error de validación"); 
            return;
        }

        setCargando(true);

        try {
            if (isEditing) {
                await actualizarUbicacion(ubicacionEditar.id, datos);
            } else {
                await guardarUbicacion(datos);
                eliminarBorrador(usuarioId);
            }
            onSuccess();
            onCancel();
        } catch (err) {
            setError(obtenerMensajeError(err, "Error al procesar la solicitud."));
        } finally {
            setCargando(false);
        }
    };

    const handleDescartar = async () => {
        const confirmar = await pedirConfirmacion({
            titulo: "Descartar borrador",
            mensaje: "¿Estás seguro de que deseas descartar este borrador? Se perderán todos los datos ingresados.",
        });

        if (!confirmar) return;

        eliminarBorrador(usuarioId);
        onCancel();
    };

    return (
        <Form
            titulo={isEditing ? "Editar ubicación" : "Agregar nueva ubicación"}
            descripcion={isEditing ? "Modifique los datos de la ubicación" : "Ingrese los datos para la nueva ubicación"}
            onCancel={onCancel}
            onDiscard={!isEditing && hayDatosIngresados ? handleDescartar : undefined}
            onSubmit={handleSubmit}
            textoBoton={cargando ? "Guardando..." : isEditing ? "Actualizar" : "Guardar"}
            iconoBoton="fa-solid fa-floppy-disk"
        >
            {error && <p className="error-texto col-span-6" role="alert">{error}</p>}
            <div className="col-span-6">
                <Text
                    label="Nombre:"
                    id="nombre"
                    name="nombre"
                    placeholder="Ingrese el nombre de la ubicación"
                    value={formData.nombre}
                    onChange={handleChange}
                    maxLength={100}
                    required
                />
            </div>
            <div className="col-span-6">
                <Select
                    label="Categoría:"
                    id="categoria"
                    name="categoria"
                    value={formData.categoria}
                    onChange={handleChange}
                    opciones={opcionesCategoria}
                    required
                />
            </div>
            <div className="col-span-6">
                <Textarea
                    label="Descripción:"
                    id="descripcion"
                    name="descripcion"
                    placeholder="Ingrese la descripción de la ubicación"
                    value={formData.descripcion}
                    onChange={handleChange}
                    required
                />
            </div>
            {isEditing && (
                <div className="col-span-6">
                    <Select
                        label="Estado:"
                        id="estado"
                        name="estado"
                        value={formData.estado}
                        onChange={handleChange}
                        opciones={opciones_estado}
                        required
                    />
                </div>
            )}
        </Form>
    );
}

function Ubicaciones() {
    const { usuario, tienePermiso } = useAuth();
    const puedeCrear = tienePermiso("location.create");
    const puedeEditar = tienePermiso("location.update");
    const puedeEliminar = tienePermiso("location.delete");
    const puedeVerCategorias = tienePermiso("location-category.view");
    const { peligro } = useToast();
    const usuarioId = usuario?.id;
    const [mostrarFormulario, setMostrarFormulario] = useState(false);
    const [ubicacionAEditar, setUbicacionAEditar] = useState(null);
    const [ubicaciones, setUbicaciones] = useState([]);
    const [categorias, setCategorias] = useState([]);
    const [cargando, setCargando] = useState(true);

    const ubicacionesParaBuscar = useMemo(
        () => ubicaciones.map((ubicacion) => ({
            ...ubicacion,
            categoriaBusqueda: ubicacion.location_category?.name
                ?? ubicacion.locationCategory?.name
                ?? "",
            estadoBusqueda: etiqueta_estado[ubicacion.status] ?? ubicacion.status ?? "",
        })),
        [ubicaciones]
    );

    const { busqueda, setBusqueda, filtrosEspeciales, setFiltroEspecial, itemsFiltrados: ubicacionesFiltradas } = useSearch(
        ubicacionesParaBuscar,
        ["name", "description", "categoriaBusqueda", "estadoBusqueda"]
    );
    const hayFiltros =
        busqueda.trim() !== "" ||
        Object.values(filtrosEspeciales).some((v) => v !== "" && v != null);

    const handleBorrarFiltros = () => {
        setBusqueda("");
        setFiltroEspecial("status", "");
        setFiltroEspecial("location_category_id", "");
        setPaginaActual(1);
    };

    const { datosPagina, paginaActual, totalPaginas, setPaginaActual, elementosPorPagina, setElementosPorPagina } = usePaginacion(ubicacionesFiltradas, 10);
    useEffect(() => {
        setPaginaActual(1);
    }, [busqueda, filtrosEspeciales, setPaginaActual]);

    const cargarDatos = async () => {
        setCargando(true);
        try {
            const data = await obtenerUbicaciones();
            setUbicaciones(Array.isArray(data.ubicaciones) ? data.ubicaciones : []);
            setCategorias(Array.isArray(data.categorias) ? data.categorias : []);
        } catch (err) {
            console.error("No se pudieron cargar las ubicaciones", err);
            peligro("No se pudieron cargar las ubicaciones.");
            setUbicaciones([]);
            setCategorias([]);
        } finally {
            setCargando(false);
        }
    };

    useEffect(() => {
        let activo = true;
        obtenerUbicaciones()
            .then((data) => {
                if (!activo) return;
                setUbicaciones(Array.isArray(data.ubicaciones) ? data.ubicaciones : []);
                setCategorias(Array.isArray(data.categorias) ? data.categorias : []);
            })
            .catch((err) => {
                if (!activo) return;
                console.error("No se pudieron cargar las ubicaciones", err);
                peligro("No se pudieron cargar las ubicaciones.");
                setUbicaciones([]);
                setCategorias([]);
            })
            .finally(() => {
                if (activo) setCargando(false);
            });
        return () => { activo = false; };
    }, [peligro]);

    const handleCrear = () => {
        setUbicacionAEditar(null);
        setMostrarFormulario(true);
    };

    const handleEditar = (ubicacion) => {
        setUbicacionAEditar(ubicacion);
        setMostrarFormulario(true);
    };

    const pedirConfirmacion = useConfirm();
    const handleEliminar = async (id) => {
        if (await pedirConfirmacion({
            titulo: "Eliminar ubicación",
            mensaje: "¿Seguro que quieres eliminar esta ubicación? Esta acción no se puede deshacer.",
        })) {
            try {
                await eliminarUbicacion(id);
                cargarDatos();
            } catch (err) {
                peligro(obtenerMensajeError(err, "No se pudo eliminar la ubicación."));
            }
        }
    };

    const opcionesCategorias = [
        { valor: "", etiqueta: "Todas las categorías" },
        ...categorias.map(cat => ({ valor: cat.id, etiqueta: cat.name }))
    ];

    const opcionesEstados = [
        { valor: "", etiqueta: "Todos los estados" },
        { valor: "active", etiqueta: "Activo" },
        { valor: "inactive", etiqueta: "Inactivo" }
    ];

    if (cargando) {
        return (
            <SkeletonTable
                header={
                    <PageWelcome
                        titulo="UBICACIONES"
                        descripcion="Este es el formato de las ubicaciones."
                        mostrarHistorial={true}
                    />
                }
                columns={5}
                label="Cargando ubicaciones"
            />
        );
    }
    return (
        <div className="list-grid">
            <header className="bienvenida">
                <PageWelcome
                    titulo="UBICACIONES"
                    descripcion="Este es el formato de las ubicaciones."
                    mostrarHistorial={true}
                />
                <Searcher
                    value={busqueda}
                    onChange={(e) => setBusqueda(e.target.value)}
                    elementosPorPagina={elementosPorPagina}
                    setElementosPorPagina={setElementosPorPagina}
                    placeholder="Buscar por nombre, descripción, categoría o estado"
                    filtrosAdicionales={
                        <>
                            <Select
                                label="Categoría"
                                id="filtroCategoria"
                                name="filtroCategoria"
                                value={filtrosEspeciales.location_category_id || ""}
                                onChange={(e) => setFiltroEspecial('location_category_id', e.target.value)}
                                opciones={opcionesCategorias}
                            />
                            <Select
                                label="Estado"
                                id="filtroEstado"
                                name="filtroEstado"
                                value={filtrosEspeciales.status || ""}
                                onChange={(e) => setFiltroEspecial('status', e.target.value)}
                                opciones={opcionesEstados}
                            />
                            {hayFiltros && (
                                <BotonAccion
                                    clase='btn-borrar'
                                    icono={reestablecerFiltrosIcon}
                                    texto="Borrar filtros"
                                    onClick={handleBorrarFiltros}
                                    titulo="Quitar la búsqueda y todos los filtros"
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
                            <th>Nombre</th>
                            <th>Descripción</th>
                            <th>Categoría</th>
                            <th>Estado</th>
                            <th>Acciones</th>
                        </tr>
                    </thead>
                    <tbody>
                        {cargando ? (
                            <tr>
                                <td colSpan="5" style={{ textAlign: "center" }}>Cargando ubicaciones...</td>
                            </tr>
                        ) : datosPagina.length > 0 ? (
                            datosPagina.map((ubi) => (
                                <tr key={ubi.id}>
                                    <td>{ubi.name}</td>
                                    <td>{ubi.description}</td>
                                    <td>{ubi.location_category?.name}</td>
                                    <td>{etiqueta_estado[ubi.status]}</td>
                                    <td>
                                        <div className="btn-container__acciones">
                                            <BotonLink
                                                link={`/ubications/cardubication/${ubi.id}` }
                                                clase="btn-editar"
                                                imgDark={verIconoDark}
                                                img={verIcono}
                                                titulo="Ver lo que hay en esta ubicación"
                                            />
                                            {puedeEditar && (
                                            <BotonAccion
                                                clase="btn-editar"
                                                onClick={() => handleEditar(ubi)}
                                                titulo="Editar registro"
                                                icono={editarIcono}
                                                iconoDark={editarIconoDark}
                                            />
                                            )}
                                            {puedeEliminar && (
                                            <BotonAccion
                                                clase="btn-borrar"
                                                onClick={() => handleEliminar(ubi.id)}
                                                titulo="Eliminar registro"
                                                icono={borrarIcono}
                                            />
                                            )}
                                        </div>
                                    </td>
                                </tr>
                            ))
                        ) : (
                            <tr>
                                <td colSpan="5" style={{ textAlign: "center" }}>
                                    {hayFiltros
                                        ? "No se encontraron resultados para tu búsqueda o filtros"
                                        : "No hay ubicaciones registradas"}
                                </td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>
            <div className="btn-container-page">
                <div className="btn-container">
                    {puedeCrear && (
                    <Boton
                        clase="btn-azul"
                        img={agregarIcon}
                        texto="Nueva Ubicación"
                        onClick={handleCrear}
                        titulo="Registrar nueva ubicación"
                    />
                    )}
                    {puedeVerCategorias && (
                        <BotonLink
                            link="/ubications/categoriesubications"
                            clase="btn-2"
                            img={listaIcon}
                            texto="Categorías Ubicaciones"
                            titulo="Ir a la página de Categorías Ubicaciones"
                        />
                    )}
                </div>
                <Paginacion
                    paginaActual={paginaActual}
                    totalPaginas={totalPaginas}
                    setPaginaActual={setPaginaActual}
                    totalDatos={ubicacionesFiltradas.length}
                />
            </div>
            {mostrarFormulario && (puedeCrear || puedeEditar) && (
                <Formulario
                    key={`${usuarioId ?? "sin-usuario"}-${ubicacionAEditar?.id ?? "nuevo"}`}
                    ubicacionEditar={ubicacionAEditar}
                    categorias={categorias}
                    onCancel={() => setMostrarFormulario(false)}
                    onSuccess={cargarDatos}
                    usuarioId={usuarioId}
                />
            )}
        </div>
    );
}

export default Ubicaciones;