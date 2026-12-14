import { useState, useEffect, useMemo } from "react";
import { useParams } from "react-router-dom";
import { Boton, BotonAccion, BotonLink } from "../../components/common/Button";
import ExportDropdown from "../../components/common/ExportDropdown";
import { PageWelcome, Searcher } from "../../components/common/welcome";
import { Form, Text, Textarea, Select, Dropzone } from '../../components/common/forms';
import { obtenerMedicionPorId, actualizarDetalleGases, actualizarCabeceraGases } from "../../api/gasMeasurement";
import { useSearch } from "../../hooks/useSearch";
import SkeletonsFormatTables from "../../components/common/skeletons/SkeletonsFormatTables";
import { useToast } from "../../context/ToastContext.jsx";
import { useConfirm } from "../../context/ConfirmContext.jsx";
import { useAuth } from "../../context/AuthContext.jsx";
import { validarGroserias } from "../../components/common/Validations";
import { exportarGasExcelUnitario, exportarGasPdfUnitario } from "../../api/gasMeasurement";
import api from "../../api/axios";
import editarIcono from "../../assets/icons/editar.svg";
import editarIconoDark from "../../assets/icons/editar-2.svg";
import agregarIcon from "../../assets/icons/agregar.svg";
import izquierdaIcon from "../../assets/icons/flecha-izquierda.svg";
import izquierdaIcon2 from "../../assets/icons/flecha-izquierda2.svg";
import reestablecerFiltrosIcon from "../../assets/icons/reestablecerFiltros.svg";

const gases = [
    { key: 'oxygen', label: 'O2', nombre: 'Oxígeno', simbolo: '%', max: 100 },
    { key: 'methane', label: 'CH4', nombre: 'Metano', simbolo: '%', max: 100 },
    { key: 'carbon_dioxide', label: 'CO2', nombre: 'Dióxido de carbono', simbolo: '%', max: 100 },
    { key: 'carbon_monoxide', label: 'CO', nombre: 'Monóxido de carbono', simbolo: 'PPM', max: 999 },
    { key: 'hydrogen_sulfide', label: 'H2S', nombre: 'Ácido sulfhídrico', simbolo: 'PPM', max: 999 },
    { key: 'nitrogen_dioxide', label: 'NO₂', nombre: 'Dióxido de nitrógeno', simbolo: 'PPM', max: 999 },
];

const camposBusqueda = [...gases.map((g) => g.key), 'responsible_name', 'observation'];

const obtenerClaveBorrador = (usuarioId, detalleId) =>
    `mantia_borrador_gases_${usuarioId}_${detalleId}`;

const obtenerBorrador = (usuarioId, detalleId) => {
    if (!usuarioId || !detalleId) return null;

    try {
        const borrador = sessionStorage.getItem(obtenerClaveBorrador(usuarioId, detalleId));
        return borrador ? JSON.parse(borrador) : null;
    } catch (error) {
        console.error("Error al recuperar el borrador de gases:", error);
        return null;
    }
};

const eliminarBorrador = (usuarioId, detalleId) => {
    if (!usuarioId || !detalleId) return;
    sessionStorage.removeItem(obtenerClaveBorrador(usuarioId, detalleId));
};

const diligenciada = (detalle) => {
    if (!detalle) return false;
    const gasesCompletos = gases.every((g) => {
        const val = detalle[g.key];
        return val !== null && val !== undefined && String(val).trim() !== "";
    });

    const responsableCompleto = detalle.responsible_name !== null &&
        detalle.responsible_name !== undefined &&
        String(detalle.responsible_name).trim() !== "";

    const observacionCompleta = detalle.observation !== null &&
        detalle.observation !== undefined &&
        String(detalle.observation).trim() !== "";

    return gasesCompletos && responsableCompleto && observacionCompleta;
};

// Qué falta por llenar en el formato; [] si está completo (todos los campos son obligatorios)
const camposFaltantes = (medicion) => {
    if (!medicion) return [];
    const faltan = [];
    if (!medicion.measurement_time) faltan.push('la hora de ingreso');
    if (!medicion.chief_signature) faltan.push('la firma del jefe de mina');
    if (!medicion.sst_signature) faltan.push('la firma del líder SST');
    const sinLlenar = (medicion.detail || []).filter((d) => !diligenciada(d)).length;
    if (sinLlenar) faltan.push(`${sinLlenar} ubicación(es) sin diligenciar`);
    return faltan;
};

const tipos_firma = ['image/png', 'image/jpeg', 'image/webp'];
const peso_maximo_firma = 2 * 1024 * 1024;

function leerArchivoDataUrl(archivo) {
    return new Promise((resolve, reject) => {
        const lector = new FileReader();
        lector.onload = () => resolve(lector.result);
        lector.onerror = () => reject(new Error("No se pudo leer la imagen de la firma."));
        lector.readAsDataURL(archivo);
    });
}

async function obtenerDataUrlFirmaPerfil() {
    const resp = await api.get("/api/profile/signature", {
        responseType: "blob",
    });
    const blob = resp.data;
    if (!tipos_firma.includes(blob.type)) {
        throw new Error("La firma del perfil debe ser una imagen PNG, JPG o WEBP.");
    }
    if (blob.size > peso_maximo_firma) {
        throw new Error("La firma del perfil es demasiado pesada (máx. 2 MB).");
    }
    return leerArchivoDataUrl(blob);
}

const validar = (datos) => {
    for (const g of gases) {
        const valor = datos[g.key];
        if (valor === null) return `${g.nombre} es obligatorio.`;
        if (!/^-?\d+(\.\d+)?$/.test(valor)) return `El valor de ${g.nombre.toLowerCase()} debe ser un número.`;
        if (Number(valor) < 0) return `${g.nombre} no puede ser menor a 0.`;
        if (Number(valor) > g.max) return `${g.nombre} no puede superar ${g.max}${g.simbolo === '%' ? '%' : ''}.`;
        if (!/^\d+(\.\d{1,2})?$/.test(valor)) return `${g.nombre} admite máximo 2 decimales.`;
    }
    if (!datos.responsible_name) return "El responsable de la medición es obligatorio.";
    if (!datos.observation) return "Las observaciones son obligatorias.";
    if (datos.responsible_name) {
        if (datos.responsible_name.length > 100) return "El nombre del responsable no puede superar los 100 caracteres.";
    }
    if (datos.observation) {
        if (datos.observation.length > 100) return "La observación no puede superar los 100 caracteres.";
    }
    const erroresGroserias = validarGroserias({ 
        responsible_name: datos.responsible_name, 
        observation: datos.observation
    });
    if (erroresGroserias.responsible_name) return erroresGroserias.responsible_name;
    if (erroresGroserias.observation) return erroresGroserias.observation;
    return null;
};

function FormularioGases({ detalle, onCancel, onSuccess, usuarioId }) {
    const isEditing = diligenciada(detalle);
    const [borradorInicial] = useState(() =>
        isEditing ? null : obtenerBorrador(usuarioId, detalle.id)
    );
    const [formData, setFormData] = useState(() => ({
        ...Object.fromEntries(gases.map((g) => [g.key, borradorInicial?.[g.key] ?? detalle[g.key] ?? ''])),
        responsible_name: borradorInicial?.responsible_name ?? detalle.responsible_name ?? '',
        observation: borradorInicial?.observation ?? detalle.observation ?? ''
    }));
    const [cargando, setCargando] = useState(false);
    const { advertencia } = useToast(); 
    const pedirConfirmacion = useConfirm();

    const hayDatosIngresados = Object.values(formData)
        .some(valor => String(valor ?? "").trim() !== "");

    useEffect(() => {
        if (isEditing || !usuarioId) return;

        try {
            sessionStorage.setItem(
                obtenerClaveBorrador(usuarioId, detalle.id),
                JSON.stringify(formData)
            );
        } catch (error) {
            console.error("Error al guardar el borrador de gases:", error);
        }
    }, [isEditing, usuarioId, detalle.id, formData]);

    const handleChange = (e) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
    };

    const handleSubmit = async (e) => {
        if (e && e.preventDefault) e.preventDefault();
        const datos = Object.fromEntries(Object.entries(formData).map(([campo, valor]) => [campo, String(valor).trim() === '' ? null : String(valor).trim()]));
        const errorValidacion = validar(datos);
        if (errorValidacion) {
            advertencia(errorValidacion, "Error de validación"); 
            return;
        }

        setCargando(true);

        try {
            await actualizarDetalleGases(detalle.id, datos);
            if (!isEditing) eliminarBorrador(usuarioId, detalle.id);
            onSuccess();
            onCancel();
        } catch (err) {
            const errores = err.response?.data?.errors;
            const mensajeError = errores ? Object.values(errores).flat()[0] : err.response?.data?.message || "Error al procesar la solicitud.";
            advertencia(mensajeError, "Error del servidor"); 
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

        eliminarBorrador(usuarioId, detalle.id);
        onCancel();
    };

    return (
        <Form
            titulo={isEditing ? "Editar registro" : "Agregar nuevo registro"}
            descripcion={isEditing ? "Modifica los datos de la medición" : "Ingresa los datos del formulario diario de gases"}
            onCancel={onCancel}
            onDiscard={!isEditing && hayDatosIngresados ? handleDescartar : undefined}
            onSubmit={handleSubmit}
            textoBoton={cargando ? "Guardando..." : isEditing ? "Actualizar" : "Guardar"}
            iconoBoton="fa-solid fa-floppy-disk"
        >
            <div className="col-span-6">
                <Text
                    label="Ubicación:"
                    id="ubicacion"
                    name="ubicacion"
                    value={detalle.ubicacion}
                    disabled
                />
            </div>
            {gases.map((g) => (
                <div className="col-span-3" key={g.key}>
                    <Text
                        label={`${g.nombre}:`}
                        id={g.key}
                        name={g.key}
                        type="number"
                        step="any"
                        min="0"
                        max={g.max}
                        placeholder={`Nivel de ${g.label}`}
                        value={formData[g.key]}
                        onChange={handleChange}
                        required
                    />
                </div>
            ))}
            <div className="col-span-6">
                <Text
                    label="Responsable de la medición:"
                    id="responsible_name"
                    name="responsible_name"
                    placeholder="Nombre responsable"
                    value={formData.responsible_name}
                    onChange={handleChange}
                    maxLength={100}
                    required
                />
            </div>
            <div className="col-span-6">
                <Textarea
                    label="Observaciones"
                    id="observation"
                    name="observation"
                    rows={4}
                    maxLength={100}
                    placeholder="Observaciones"
                    value={formData.observation}
                    onChange={handleChange}
                    required
                />
            </div>
        </Form>
    );
}

export function FormatoGases() {
    const { advertencia } = useToast();
    const { usuario, tienePermiso } = useAuth();
    const puedeEditar = tienePermiso("gas-measurements.update");
    const usuarioId = usuario?.id;
    const { id } = useParams();
    const [medicion, setMedicion] = useState(null);
    const [cargando, setCargando] = useState(true);
    const [detalleEditar, setDetalleEditar] = useState(null);
    const [firmandoCampo, setFirmandoCampo] = useState(null);

    const rolesUsuario = usuario?.roles?.map((r) => (typeof r === "string" ? r : r.name)) || [];
    const esPrivilegiado =
        rolesUsuario.includes("Jefe de mina") || rolesUsuario.includes("Superadministrador");
    const esLiderSst = rolesUsuario.some((rol) =>
        /sst/i.test(rol)
    );

    const puedeGestionarFirmaCampo = (campo) => {
        if (!medicion || !puedeEditar) return false;
        if (esPrivilegiado) return true;
        if (campo === "chief_signature") return rolesUsuario.includes("Jefe de mina");
        if (campo === "sst_signature") return esLiderSst;
        return false;
    };

    const detalles = useMemo(
        () => (medicion?.detail || []).map((d) => ({ ...d, ubicacion: d.location?.name })),
        [medicion]
    );

    const { busqueda, setBusqueda, filtrosEspeciales, setFiltroEspecial, itemsFiltrados: detallesFiltrados } = useSearch(
        detalles,
        camposBusqueda
    );
    const hayFiltros =
        busqueda.trim() !== "" ||
        Object.values(filtrosEspeciales).some((v) => v !== "" && v != null);

    const handleBorrarFiltros = () => {
        setBusqueda("");
        setFiltroEspecial("ubicacion", "");
        setFiltroEspecial("responsible_name", "");
    };

    const cargarDatos = async (avisar = false) => {
        try {
        const respuesta = await obtenerMedicionPorId(id);
        setMedicion(respuesta.data); 
        if (avisar) {
            const faltan = camposFaltantes(respuesta.data);
            if (faltan.length) advertencia(`Falta diligenciar: ${faltan.join(', ')}.`, "Formato incompleto");
        }
        } catch (err) {
            console.error("Error al cargar la medición:", err);
        } finally {
            setCargando(false);
        }
    };

    useEffect(() => {
        cargarDatos(true);
    }, [id]);

    const guardarCabecera = async (datos) => {
        if (!puedeEditar) return;
        setMedicion((prev) => ({ ...prev, ...datos }));
        try {
            await actualizarCabeceraGases(id, datos);
        } catch (err) {
    // El aviso de error lo muestra api/axios.js; aquí solo se restaura lo guardado
    console.error("No se pudieron guardar los datos:", err);
    cargarDatos();
        }       
    };

    const handleHora = (e) => guardarCabecera({ measurement_time: e.target.value || null });

    const aplicarArchivoFirma = async (campo, archivo) => {
        if (!archivo || !puedeGestionarFirmaCampo(campo)) return;
        if (!tipos_firma.includes(archivo.type)) {
            advertencia("La firma debe ser una imagen PNG, JPG o WEBP.");
            return;
        }
        if (archivo.size > peso_maximo_firma) {
            advertencia("La firma es demasiado pesada (máx. 2 MB).");
            return;
        }
        try {
            const dataUrl = await leerArchivoDataUrl(archivo);
            await guardarCabecera({ [campo]: dataUrl });
        } catch {
            advertencia("No se pudo leer la imagen de la firma.");
        }
    };

    const handleFirma = (campo) => (e) => {
        const archivo = e.target?.files?.[0];
        if (e.target) e.target.value = '';
        aplicarArchivoFirma(campo, archivo);
    };

    const handleSoltarFirma = (campo) => (e) => {
        const archivo = e.dataTransfer?.files?.[0];
        aplicarArchivoFirma(campo, archivo);
    };

    const handleQuitarFirma = (campo) => () => {
        if (!puedeGestionarFirmaCampo(campo)) return;
        guardarCabecera({ [campo]: null });
    };

    const handleFirmarPerfil = (campo) => async () => {
        if (!usuario?.signature_url || firmandoCampo || !puedeGestionarFirmaCampo(campo)) return;
        setFirmandoCampo(campo);
        try {
            const dataUrl = await obtenerDataUrlFirmaPerfil();
            await guardarCabecera({ [campo]: dataUrl });
        } catch (err) {
            advertencia(err?.message || "No se pudo cargar tu firma de perfil.");
        } finally {
            setFirmandoCampo(null);
        }
    };

    const [anio, mes, dia] = useMemo(() => {
        if (!medicion || !medicion.measurement_date) {
            return ['', '', ''];
        }
        return medicion.measurement_date.split('-');
    }, [medicion]);

    const opcionesUbicacion = [
        { valor: "", etiqueta: "Todas las ubicaciones" },
        ...[...new Set(detalles.map((d) => d.ubicacion))].map((u) => ({ valor: u, etiqueta: u }))
    ];
    const opcionesResponsable = [
        { valor: "", etiqueta: "Todos los responsables" },
        ...[...new Set(detalles.map((d) => d.responsible_name).filter(Boolean))].map((r) => ({ valor: r, etiqueta: r }))
    ];

    const renderBloqueFirma = (campo, label, previewLabel) => {
        const editable = puedeGestionarFirmaCampo(campo);
        const preview = medicion?.[campo] || "";

        return (
            <>
                <div
                    style={
                        editable
                            ? undefined
                            : { pointerEvents: "none", opacity: 0.7 }
                    }
                >
                    <Dropzone
                        label={label}
                        id={campo === "chief_signature" ? "firmaJefeMina" : "firmaResponsable"}
                        name={campo === "chief_signature" ? "firmaJefeMina" : "firmaResponsable"}
                        ayuda="Formatos de imagen, hasta 2 MB"
                        accept="image/png,image/jpeg,image/webp"
                        preview={preview}
                        previewLabel={previewLabel}
                        onChange={editable ? handleFirma(campo) : undefined}
                        onFileDrop={editable ? handleSoltarFirma(campo) : undefined}
                        onRemove={editable && preview ? handleQuitarFirma(campo) : undefined}
                    />
                </div>

                {editable && usuario?.signature_url && !preview && (
                    <div
                        className="btn-container"
                        style={{ justifyContent: "flex-start", marginTop: "0.75rem" }}
                    >
                        <Boton
                            clase="btn-2"
                            icono="fa-solid fa-file-signature"
                            texto={firmandoCampo === campo ? "Firmando..." : "Firmar"}
                            onClick={handleFirmarPerfil(campo)}
                            loading={firmandoCampo === campo}
                            titulo="Firmar con la firma guardada en tu perfil"
                        />
                    </div>
                )}
            </>
        );
    };

    if (cargando) return <SkeletonsFormatTables type="gas" />;
    return (
        <div className="list-grid">
            <header className="bienvenida">
                <PageWelcome
                    titulo="FORMATO DE GASES"
                    descripcion="Este es el formato de la medición de gases."
                    mostrarHistorial={true}
                />
                <Searcher
                    value={busqueda}
                    onChange={(e) => setBusqueda(e.target.value)}
                    placeholder="Buscar por nivel de gas, responsable, observaciones"
                    filtrosAdicionales={
                        <>
                            <Select
                                label="Ubicación"
                                id="filtroUbicacion"
                                name="filtroUbicacion"
                                value={filtrosEspeciales.ubicacion || ""}
                                onChange={(e) => setFiltroEspecial('ubicacion', e.target.value)}
                                opciones={opcionesUbicacion}
                            />
                            <Select
                                label="Responsable"
                                id="filtroResponsable"
                                name="filtroResponsable"
                                value={filtrosEspeciales.responsible_name || ""}
                                onChange={(e) => setFiltroEspecial('responsible_name', e.target.value)}
                                opciones={opcionesResponsable}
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
                <table className="form">
                    <tbody>
                        <tr>
                            <th colSpan="10">FORMATO MEDICIÓN DE GASES MINA DIDÁCTICA</th>
                        </tr>
                        <tr>
                            <th colSpan="4" rowSpan="2">Mina Didáctica Sena</th>
                            <th colSpan="3">Fecha de medición:</th>
                            <th data-label="dia">{dia || "--"}</th>
                            <th data-label="mes">{mes || "--"}</th>
                            <th data-label="año">{anio || "----"}</th>
                        </tr>
                        <tr>
                            <th colSpan="3">Hora Ingreso a Monitoreo:</th>
                            <td colSpan="3" data-label="hora">
                                <input
                                    type="time"
                                    className="form-input"
                                    value={medicion?.measurement_time?.slice(0, 5) || ''}
                                    onChange={handleHora}
                                    disabled={!medicion || !puedeEditar}
                                />
                            </td>
                        </tr>

                        <tr>
                            <th rowSpan="2">Labor/Hora</th>
                            <th colSpan="9">REPORTE REGISTRO Y MEDICIÓN DE GASES </th>
                        </tr>
                        <tr>
                            {gases.map((g) => (
                                <th key={g.key}>{g.simbolo}<br />{g.label}</th>
                            ))}
                            <th>Responsable de la<br />medición</th>
                            <th>Observaciones</th>
                            <th></th>
                        </tr>
                        {cargando ? (
                            <tr>
                                <td colSpan="10" style={{ textAlign: "center" }}>Cargando formato...</td>
                            </tr>
                        ) : detallesFiltrados.length > 0 ? (
                            detallesFiltrados.map((d) => (
                                <tr key={d.id}>
                                    <th>{d.ubicacion}</th>
                                    {gases.map((g) => (
                                        <td key={g.key} data-label={`Valor ${g.label}`}>
                                            {d[g.key] !== null ? Number(d[g.key]) : ''}
                                        </td>
                                    ))}
                                    <td data-label="Responsable de la medición">{d.responsible_name}</td>
                                    <td data-label="Observaciones">{d.observation}</td>
                                    <td>
                                        {puedeEditar && (
                                            <div className="btn-container__acciones">
                                                {diligenciada(d) ? (
                                                    <BotonAccion
                                                        clase="btn-editar"
                                                        icono={editarIcono}
                                                        iconoDark={editarIconoDark}
                                                        titulo="Editar registro"
                                                        onClick={() => setDetalleEditar(d)}
                                                    />
                                                ) : (
                                                    <Boton
                                                        clase="btn-azul"
                                                        img={agregarIcon}
                                                        titulo="Agregar registro"
                                                        onClick={() => setDetalleEditar(d)}
                                                    />
                                                )}
                                            </div>
                                        )}
                                    </td>
                                </tr>
                            ))
                        ) : (
                            <tr>
                                <td colSpan="10" style={{ textAlign: "center" }}>
                                    {hayFiltros
                                        ? "No se encontraron resultados para tu búsqueda o filtros"
                                        : "No hay ubicaciones registradas en este formato"}
                                </td>
                            </tr>
                        )}
                        <tr>
                            <th colSpan="2" rowSpan="3">VLP valores límites<br />permisibles para gases<br />en PPM y %</th>
                            <th>CH4</th>
                            <th>CO2</th>
                            <th>CO</th>
                            <th>H2S</th>
                            <th>NO₂</th>
                            <th colSpan="3" rowSpan="3">La concentración de oxígeno en el aire debe ser mínimo<br />O2 = 19.5% y no mayor a O2 = 23.5% en volumen.</th>
                        </tr>
                        <tr>
                            <th>%</th>
                            <th>%</th>
                            <th>PPM</th>
                            <th>PPM</th>
                            <th>PPM</th>
                        </tr>
                        <tr>
                            <th>1</th>
                            <th>0.5</th>
                            <th>25</th>
                            <th>1</th>
                            <th>0.2</th>
                        </tr>

                        <tr>
                            <td colSpan="6">
                                {renderBloqueFirma("chief_signature", "FIRMA DE JEFE DE MINA:", "Firma Jefe")}
                            </td>
                            <td colSpan="5">
                                {renderBloqueFirma("sst_signature", "Vo. Bo. LÍDER SST:", "Firma SST")}
                            </td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <div className="btn-container">
                <div className="footer-btns">
                    <BotonLink
                        link="/gases"
                        clase="btn-regresar"
                        img={izquierdaIcon}
                        imgDark={izquierdaIcon2}
                        texto="Regresar"
                        titulo="Ir a la página de Medición de gases"
                    />
                </div>
                <ExportDropdown
                    opciones={[
                        {
                            formato: "excel",
                            texto: "Exportar Excel",
                            onClick: () => exportarGasExcelUnitario(medicion.id, medicion.measurement_date),
                            titulo: "Exportar en un archivo de Excel",
                        },
                        {
                            formato: "pdf",
                            texto: "Exportar PDF",
                            onClick: () => exportarGasPdfUnitario(medicion.id, medicion.measurement_date),
                            titulo: "Exportar en un archivo PDF",
                        },
                    ]}
                />
            </div>
            {puedeEditar && detalleEditar && (
                <FormularioGases
                    key={`${usuarioId ?? "sin-usuario"}-${detalleEditar.id}`}
                    detalle={detalleEditar}
                    onCancel={() => setDetalleEditar(null)}
                    onSuccess={cargarDatos}
                    usuarioId={usuarioId}
                />
            )}
        </div>
    );
}