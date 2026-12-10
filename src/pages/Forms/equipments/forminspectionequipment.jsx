import { Fragment, useState } from "react";
import { Boton } from "../../../components/common/Button";
import { Text, Textarea, Select, Dropzone } from "../../../components/common/forms";
import {
    capitalizarPrimeraLetra,
    formatearFechaCorta,
    sinCaracteresEspeciales,
    validarCaracteresEspeciales,
    validarGroserias,
} from "../../../components/common/Validations";
import { useToast } from "../../../context/ToastContext";
import { useAuth } from "../../../context/AuthContext";
import api from "../../../api/axios";

const DIAS = ["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"];
const TIPOS_FIRMA = ["image/png", "image/jpeg"];
const PESO_MAXIMO_FIRMA = 2 * 1024 * 1024;

function urlFirma(firma) {
    if (!firma) return "";
    if (/^(data:|https?:\/\/)/i.test(firma)) return firma;

    const ruta = firma.replace(/^\/+/, "").replace(/^storage\//, "");
    return `${api.defaults.baseURL.replace(/\/+$/, "")}/storage/${ruta}`;
}

async function urlArchivoFirma() {
    const resp = await api.get("/api/profile/signature", {
        responseType: "blob",
    });
    const blob = resp.data;
    const ext = blob.type === "image/jpeg" ? "jpg" : "png";
    return new File([blob], `firma-perfil.${ext}`, {
        type: blob.type || "image/png",
    });
}

function aEstadoInicial(inspeccion) {
    const valores = {};
    const observaciones = {};
    (inspeccion?.answers || []).forEach((a) => {
        if (a.value) valores[`${a.question_id}-${a.day}`] = a.value;
        if (a.observation) observaciones[a.question_id] = a.observation;
    });
    const firmas = {};
    (inspeccion?.signatures || []).forEach((f) => {
        firmas[f.role] = {
            name: f.name || "",
            id_number: f.id_number || "",
            signature: f.signature || "",
        };
    });
    return { valores, observaciones, firmas };
}

export default function FormatoInspeccion({
    format,
    equipment,
    weekStart,
    weekEnd,
    inspection = null,
    readOnly = false,
    onSave,
    enviando = false,
}) {
    const [inicial] = useState(() => aEstadoInicial(inspection));
    const [valores, setValores] = useState(inicial.valores);
    const [observaciones, setObservaciones] = useState(inicial.observaciones);
    const [firmas, setFirmas] = useState(inicial.firmas);
    const [imagenesFirma, setImagenesFirma] = useState({});
    const [origenFirma, setOrigenFirma] = useState({});
    const [casillaIniciada, setCasillaIniciada] = useState(null);
    const [headerData, setHeaderData] = useState(inspection?.header_data || {});
    const [generalObs, setGeneralObs] = useState(inspection?.general_observations || "");
    const [firmandoRol, setFirmandoRol] = useState(null);
    const { usuario } = useAuth();
    const { advertencia, peligro } = useToast();

    const rolesUsuario = usuario?.roles?.map((r) => (typeof r === "string" ? r : r.name)) || [];
    const esPrivilegiado =
        rolesUsuario.includes("Jefe de mina") || rolesUsuario.includes("Superadministrador");

    const tieneDatos = (f) =>
        Boolean(f?.name?.trim() || f?.id_number?.trim() || f?.signature);

    const esFirmaDeOtro = (rol) => {
        const f = firmas[rol];
        if (!tieneDatos(f)) return false;
        if (casillaIniciada === rol || imagenesFirma[rol] || origenFirma[rol] === "perfil") {
            return false;
        }
        if (usuario?.document_number && f.id_number?.trim()) {
            return f.id_number.trim() !== String(usuario.document_number).trim();
        }
        return false;
    };

    const rolActivoUsuario = (() => {
        if (esPrivilegiado) return null;
        if (casillaIniciada && tieneDatos(firmas[casillaIniciada])) return casillaIniciada;
        const encontrada = Object.entries(firmas).find(
            ([rol, f]) =>
                !esFirmaDeOtro(rol) &&
                (imagenesFirma[rol] ||
                    origenFirma[rol] === "perfil" ||
                    (usuario?.document_number &&
                        f?.id_number?.trim() === String(usuario.document_number).trim()))
        );
        return encontrada ? encontrada[0] : null;
    })();

    const puedeGestionarFirma = (rol) => {
        if (readOnly) return false;
        if (esPrivilegiado) return true;
        if (esFirmaDeOtro(rol)) return false;
        if (rolActivoUsuario && rolActivoUsuario !== rol) return false;
        return true;
    };

    const firmantes = format.signers?.length
        ? format.signers
        : [{ key: "inspector", label: "Realiza la inspección" }];

    const conRespuesta = new Set((inspection?.answers || []).map((a) => a.question_id));
    const preguntasVisibles = (seccion) =>
        seccion.questions.filter((q) => q.is_active || conRespuesta.has(q.id));

    const cambiarValor = (qid, dia, valor) =>
        setValores((prev) => ({ ...prev, [`${qid}-${dia}`]: valor }));
    const cambiarObs = (qid, texto) =>
        setObservaciones((prev) => ({
            ...prev,
            [qid]: capitalizarPrimeraLetra(texto),
        }));
    const cambiarFirma = (rol, campo, valor) => {
        setFirmas((prev) => {
            const siguiente = { ...prev[rol], [campo]: valor };
            if (!esPrivilegiado) {
                if (tieneDatos(siguiente)) {
                    setCasillaIniciada((actual) => actual || rol);
                } else if (casillaIniciada === rol) {
                    setCasillaIniciada(null);
                }
            }
            return { ...prev, [rol]: siguiente };
        });
    };

    const aplicarArchivoFirma = (rol, archivo) => {
        if (!archivo) return;
        if (!TIPOS_FIRMA.includes(archivo.type)) {
            advertencia("La firma debe ser una imagen PNG o JPG.");
            return;
        }
        if (archivo.size > PESO_MAXIMO_FIRMA) {
            advertencia("La firma es demasiado pesada (máx. 2 MB).");
            return;
        }

        const lector = new FileReader();
        lector.onload = () => {
            setImagenesFirma((prev) => ({ ...prev, [rol]: archivo }));
            setOrigenFirma((prev) => ({ ...prev, [rol]: "manual" }));
            if (!esPrivilegiado) setCasillaIniciada(rol);
            setFirmas((prev) => ({
                ...prev,
                [rol]: { ...prev[rol], signature: lector.result },
            }));
        };
        lector.onerror = () => peligro("No se pudo leer la imagen de la firma.");
        lector.readAsDataURL(archivo);
    };

    const cambiarImagenFirma = (rol) => (e) => {
        if (!puedeGestionarFirma(rol)) return;
        const archivo = e.target.files?.[0];
        e.target.value = "";
        aplicarArchivoFirma(rol, archivo);
    };

    const soltarImagenFirma = (rol) => (e) => {
        if (!puedeGestionarFirma(rol)) return;
        const archivo = e.dataTransfer?.files?.[0];
        aplicarArchivoFirma(rol, archivo);
    };

    const quitarFirma = (rol) => () => {
        if (!puedeGestionarFirma(rol)) return;

        const fuePorBotonPerfil = origenFirma[rol] === "perfil";

        setImagenesFirma((prev) => {
            const copia = { ...prev };
            delete copia[rol];
            return copia;
        });

        setOrigenFirma((prev) => {
            const copia = { ...prev };
            delete copia[rol];
            return copia;
        });

        setFirmas((prev) => {
            const actual = prev[rol] || {};
            const siguiente = {
                ...actual,
                signature: "",
                name: fuePorBotonPerfil ? "" : actual.name,
                id_number: fuePorBotonPerfil ? "" : actual.id_number,
            };
            if (!esPrivilegiado && !tieneDatos(siguiente) && casillaIniciada === rol) {
                setCasillaIniciada(null);
            }
            return { ...prev, [rol]: siguiente };
        });
    };

    const firmarConPerfil = (rol) => async () => {
        if (!usuario?.signature_url || firmandoRol || !puedeGestionarFirma(rol)) return;
        setFirmandoRol(rol);
        try {
            const archivo = await urlArchivoFirma();
            if (!TIPOS_FIRMA.includes(archivo.type)) {
                advertencia("La firma del perfil debe ser una imagen PNG o JPG.");
                return;
            }
            if (archivo.size > PESO_MAXIMO_FIRMA) {
                advertencia("La firma del perfil es demasiado pesada (máx. 2 MB).");
                return;
            }

            const lector = new FileReader();
            lector.onload = () => {
                setImagenesFirma((prev) => ({ ...prev, [rol]: archivo }));
                setOrigenFirma((prev) => ({ ...prev, [rol]: "perfil" }));
                if (!esPrivilegiado) setCasillaIniciada(rol);
                setFirmas((prev) => {
                    const actual = prev[rol] || {};
                    const nombrePerfil = [usuario?.name, usuario?.last_name]
                        .filter(Boolean)
                        .join(" ")
                        .trim();
                    return {
                        ...prev,
                        [rol]: {
                            ...actual,
                            signature: lector.result,
                            name: actual.name?.trim() ? actual.name : nombrePerfil,
                            id_number: actual.id_number?.trim()
                                ? actual.id_number
                                : (usuario?.document_number || ""),
                        },
                    };
                });
            };
            lector.onerror = () => peligro("No se pudo leer la imagen de la firma.");
            lector.readAsDataURL(archivo);
        } catch {
            advertencia("No se pudo cargar tu firma de perfil.");
        } finally {
            setFirmandoRol(null);
        }
    };

    const guardar = () => {
        const problemas = [];
        const camposTexto = [
            ...(format.header_fields || []).map((campo) => ({
                key: `header-${campo.key}`,
                nombre: `El campo «${campo.label}»`,
                valor: headerData[campo.key] || "",
            })),
            ...firmantes.map((firmante) => ({
                key: `firma-${firmante.key}`,
                nombre: `El nombre del firmante «${firmante.label}»`,
                valor: firmas[firmante.key]?.name || "",
            })),
            ...Object.entries(observaciones).map(([qid, valor]) => ({
                key: `observacion-${qid}`,
                nombre: "La observación",
                valor,
            })),
            {
                key: "observaciones-generales",
                nombre: "Las observaciones generales",
                valor: generalObs,
            },
        ];
        const camposSinCaracteresEspeciales = Object.fromEntries(
            firmantes.map((firmante) => [
                `firma-${firmante.key}`,
                firmas[firmante.key]?.name || "",
            ])
        );
        const erroresCaracteresEspeciales = validarCaracteresEspeciales(
            camposSinCaracteresEspeciales
        );
        firmantes.forEach((firmante) => {
            if (erroresCaracteresEspeciales[`firma-${firmante.key}`]) {
                problemas.push(
                    `El nombre del firmante «${firmante.label}» solo puede contener letras, números y espacios.`
                );
            }
        });

        const erroresGroserias = validarGroserias(
            Object.fromEntries(camposTexto.map(({ key, valor }) => [key, valor]))
        );
        camposTexto.forEach(({ key, nombre }) => {
            if (erroresGroserias[key]) {
                problemas.push(`${nombre} contiene palabras inapropiadas.`);
            }
        });

        (format.header_fields || []).forEach((campo) => {
            if (!headerData[campo.key]?.trim()) {
                problemas.push(`Completa el campo «${campo.label}».`);
            }
        });

        const tieneRolInspector = firmantes.some((firmante) => firmante.key === "inspector");

        const firmantesCompletos = firmantes.filter((firmante) => {
            const firma = firmas[firmante.key] || {};
            const esInspectorObligatorio = firmante.key === "inspector";
            if (!tieneDatos(firma) && !esInspectorObligatorio) return false;

            if (!firma.name?.trim()) {
                problemas.push(`Escribe el nombre del firmante «${firmante.label}».`);
            }
            if (!firma.id_number?.trim()) {
                problemas.push(`Escribe el número de C.C. del firmante «${firmante.label}».`);
            } else if (!/^\d+$/.test(firma.id_number.trim())) {
                problemas.push(`El número de C.C. del firmante «${firmante.label}» debe contener solo números.`);
            }
            if (!firma.signature) {
                problemas.push(`Adjunta o firma con tu perfil en «${firmante.label}».`);
            }

            return Boolean(
                firma.name?.trim() &&
                firma.id_number?.trim() &&
                /^\d+$/.test(firma.id_number.trim()) &&
                firma.signature
            );
        });

        if (firmantesCompletos.length === 0 || (tieneRolInspector && !firmantesCompletos.some((f) => f.key === "inspector"))) {
            problemas.push("Completa la firma de quien realiza la inspección antes de guardar.");
        }

        if (problemas.length > 0) {
            advertencia(problemas.join(" "), "Revisa los datos obligatorios");
            return;
        }

        const filas = new Map();
        Object.entries(valores).forEach(([clave, valor]) => {
            if (!valor) return;
            const [qid, dia] = clave.split("-").map(Number);
            filas.set(clave, { question_id: qid, day: dia, value: valor, observation: null });
        });
        Object.entries(observaciones).forEach(([qid, texto]) => {
            if (!texto.trim()) return;
            const clave = `${qid}-0`;
            const fila = filas.get(clave) || { question_id: Number(qid), day: 0, value: null };
            filas.set(clave, {
                ...fila,
                observation: capitalizarPrimeraLetra(texto.trim()),
            });
        });

        onSave({
            header_data: Object.fromEntries(
                (format.header_fields || []).map((campo) => [
                    campo.key,
                    capitalizarPrimeraLetra(headerData[campo.key].trim()),
                ])
            ),
            general_observations: capitalizarPrimeraLetra(generalObs.trim()) || null,
            answers: [...filas.values()],
            signatures: firmantesCompletos.map((f) => ({
                role: f.key,
                name: capitalizarPrimeraLetra(firmas[f.key].name.trim()),
                id_number: firmas[f.key].id_number.trim(),
            })),
            signature_images: Object.fromEntries(
                firmantesCompletos
                    .filter((f) => imagenesFirma[f.key])
                    .map((f) => [f.key, imagenesFirma[f.key]])
            ),
        });
    };

    const celda = (qid, dia, seccion) => {
        const valor = valores[`${qid}-${dia}`] || "";
        if (readOnly) return valor;
        return (
            <Select
                value={valor}
                onChange={(e) => cambiarValor(qid, dia, e.target.value)}
                opciones={[
                    { valor: "", etiqueta: "" },
                    ...seccion.options.map((opcion) => ({
                        valor: opcion, etiqueta: opcion,
                    })),
                ]}
            />
        );
    };

    return (
        <div>
            <div className="card">
                <div className="table-responsive">
                    <table>
                        <tbody className="form">
                            <tr>
                                <th colSpan="6">Datos del equipo</th>
                            </tr>
                            <tr>
                                <th>Equipo:</th>
                                <td>{equipment.name}</td>
                                <th>Código:</th>
                                <td>{equipment.code || "—"}</td>
                                <th>Marca:</th>
                                <td>{equipment.brand}</td>
                            </tr>
                            <tr>
                                <th>Modelo:</th>
                                <td>{equipment.model || "—"}</td>
                                <th>Serie:</th>
                                <td>{equipment.serial_number || "—"}</td>
                                <th>Ubicación:</th>
                                <td>{equipment.ubicacion?.name || "—"}</td>
                            </tr>
                            <tr>
                                <th>Semana:</th>
                                <td>{formatearFechaCorta(weekStart)} al {formatearFechaCorta(weekEnd)}</td>
                                <th>Código del formato:</th>
                                <td>{format.code}</td>
                                <th>Versión:</th>
                                <td>{format.version}</td>
                            </tr>
                        </tbody>
                    </table>
                </div>
                <br />
                
                {(format.header_fields || []).length > 0 && (
                    <div className="form-grid">
                        {format.header_fields.map((c) => (
                            <div key={c.key} className="col-span-3">
                                {readOnly ? (
                                    <p><strong>{c.label}:</strong> {headerData[c.key] || "—"}</p>
                                ) : (
                                    <Text
                                        label={`${c.label}:`}
                                        id={`header-${c.key}`}
                                        name={`header-${c.key}`}
                                        value={headerData[c.key] || ""}
                                        required
                                        maxLength={255}
                                        onChange={(e) => setHeaderData((prev) => ({
                                            ...prev,
                                            [c.key]: capitalizarPrimeraLetra(e.target.value),
                                        }))}
                                    />
                                )}
                            </div>
                        ))}
                    </div>
                )}
            </div>
            <br />
            {format.sections.map((s, index) => (
                <Fragment key={s.id}>
                    <div className="card">
                        <h3>{s.position}. {s.title}</h3>
                        {s.instructions && <p>{s.instructions}</p>}
                        <div className="table-responsive">
                            <table>
                                <thead>
                                    <tr>
                                        <th>N.°</th>
                                        <th>Pregunta</th>
                                        {s.mode === "daily"
                                            ? DIAS.map((d) => <th key={d}>{d}</th>)
                                            : <th>Respuesta</th>}
                                        {s.has_observation && <th>Observaciones</th>}
                                    </tr>
                                </thead>
                                <tbody>
                                    {preguntasVisibles(s).map((q) => (
                                        <tr key={q.id}>
                                            <th>{s.position}.{q.position}</th>
                                            <td>{q.text}</td>
                                            {s.mode === "daily"
                                                ? DIAS.map((_, i) => <td key={i}>{celda(q.id, i + 1, s)}</td>)
                                                : <td>{celda(q.id, 0, s)}</td>}
                                            {s.has_observation && (
                                                <td>
                                                    {readOnly ? (
                                                        observaciones[q.id] || ""
                                                    ) : (
                                                        <Text
                                                          value={observaciones[q.id] || ""}
                                                          onChange={(e) => cambiarObs(q.id, e.target.value)}
                                                          maxLength={255}
                                                        />
                                                    )}
                                                </td>
                                            )}
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                    {index < format.sections.length - 1 && <br />}
                </Fragment>
            ))}
            <br />

            <div className="card">
                <h3>Observaciones generales (Opcional)</h3>
                {readOnly ? (
                    <p>{generalObs || "—"}</p>
                ) : (
                    <Textarea
                        id="observaciones-generales"
                        name="observaciones-generales"
                        rows={4}
                        placeholder="Observaciones generales de la inspección"
                        value={generalObs}
                        onChange={(e) => setGeneralObs(capitalizarPrimeraLetra(e.target.value))}
                    />
                )}
            </div>
            <br />

            <div className="card">
                <h3>Firmas</h3>
                <div className="form-grid">
                    {firmantes.map((f) => {
                        const editable = puedeGestionarFirma(f.key);
                        const esInspector = f.key === "inspector";
                        const previewSrc = urlFirma(firmas[f.key]?.signature);
                        return (
                            <div key={f.key} className="col-span-3">
                                <h4>{f.label}</h4>
                                {readOnly ? (
                                    <>
                                        {firmas[f.key]?.signature && (
                                            <img
                                                src={previewSrc}
                                                alt={`Firma de ${f.label}`}
                                                style={{ display: "block", maxWidth: "100%", maxHeight: "120px", marginBottom: "0.5rem" }}
                                            />
                                        )}
                                        <p>
                                            {firmas[f.key]?.name || "—"}
                                            {firmas[f.key]?.id_number ? ` · C.C. ${firmas[f.key].id_number}` : ""}
                                        </p>
                                    </>
                                ) : (
                                    <>
                                        <Text
                                            label="Nombre:"
                                            id={`firma-nombre-${f.key}`}
                                            name={`firma-nombre-${f.key}`}
                                            value={firmas[f.key]?.name || ""}
                                            required={esInspector}
                                            maxLength={255}
                                            disabled={!editable}
                                            onChange={(e) => {
                                                const valor = e.target.value;
                                                if (valor === "" || sinCaracteresEspeciales(valor)) {
                                                    cambiarFirma(
                                                        f.key,
                                                        "name",
                                                        capitalizarPrimeraLetra(valor)
                                                    );
                                                }
                                            }}
                                        />
                                        <Text
                                            label="C.C.:"
                                            id={`firma-cc-${f.key}`}
                                            name={`firma-cc-${f.key}`}
                                            value={firmas[f.key]?.id_number || ""}
                                            placeholder="Solo números"
                                            required={esInspector}
                                            maxLength={30}
                                            disabled={!editable}
                                            onChange={(e) => {
                                                const valor = e.target.value;
                                                if (/^\d*$/.test(valor)) {
                                                    cambiarFirma(f.key, "id_number", valor);
                                                }
                                            }}
                                        />

                                        <div
                                            style={
                                                editable
                                                    ? undefined
                                                    : { pointerEvents: "none", opacity: 0.7 }
                                            }
                                        >
                                            <Dropzone
                                                label="Firma:"
                                                id={`firma-imagen-${f.key}`}
                                                name={`firma-imagen-${f.key}`}
                                                accept="image/png,image/jpeg"
                                                ayuda="PNG o JPG, hasta 2 MB"
                                                required={esInspector}
                                                preview={previewSrc}
                                                previewAlt={`Vista previa de la firma de ${f.label}`}
                                                previewLabel={`Firma de ${f.label}`}
                                                onChange={editable ? cambiarImagenFirma(f.key) : undefined}
                                                onFileDrop={editable ? soltarImagenFirma(f.key) : undefined}
                                                onRemove={
                                                    editable && firmas[f.key]?.signature
                                                        ? quitarFirma(f.key)
                                                        : undefined
                                                }
                                            />
                                        </div>

                                        {editable && usuario?.signature_url && !firmas[f.key]?.signature && (
                                            <div
                                                className="btn-container"
                                                style={{ justifyContent: "flex-start", marginTop: "0.75rem" }}
                                            >
                                                <Boton
                                                    clase="btn-2"
                                                    icono="fa-solid fa-file-signature"
                                                    texto={firmandoRol === f.key ? "Firmando..." : "Firmar"}
                                                    onClick={firmarConPerfil(f.key)}
                                                    loading={firmandoRol === f.key}
                                                    titulo="Firmar con la firma guardada en tu perfil"
                                                />
                                            </div>
                                        )}
                                    </>
                                )}
                            </div>
                        );
                    })}
                </div>
            </div>
            <br />


            {!readOnly && (
                <div className="btn-container">
                    <Boton
                        clase="btn-azul"
                        icono="fa-solid fa-floppy-disk"
                        texto={enviando ? "Guardando..." : "Guardar inspección"}
                        onClick={guardar}
                        titulo="Guardar inspección"
                        loading={enviando}
                    />
                </div>
            )}
        </div>
    );
}