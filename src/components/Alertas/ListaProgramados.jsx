import { BotonAccion } from "../common/Button";
import { formatearRestante } from "../../hooks/useRecordatorios";
import borrarIcono from "../../assets/icons/borrar.svg";
import "../../styles/Alerts/notificaciones-sistema.css";

// Sección "Programados" de la campana: recordatorios de MANTIA IA con el tiempo que falta (hh:mm:ss).
// Usa las mismas clases de las alertas del panel.
export function ProgramadosPanel({ recordatorios, onCancelar }) {
    if (!recordatorios.length) return null;

    return (
        <section aria-label="Recordatorios programados" style={{ flexShrink: 0 }}>
            <div className="alerts-header">
                <h3>
                    <i className="fa-solid fa-clock"></i> Programados
                    <span className="alerts-contador">{recordatorios.length}</span>
                </h3>
            </div>
            <div className="alerts-list" style={{ flex: "none", maxHeight: "11rem" }}>
                {recordatorios.map((r) => (
                    <div key={r.id} className="alerta-item nivel-info" title={r.descripcion || undefined}>
                        <span className="alerta-icono">
                            <i className="fa-solid fa-hourglass-half" aria-hidden="true"></i>
                        </span>
                        <div className="alerta-cuerpo">
                            <div className="alerta-titulo">
                                <strong>{r.titulo}</strong>
                                <span className="alerta-hora" aria-label={`Faltan ${formatearRestante(r.restante)}`}>
                                    {formatearRestante(r.restante)}
                                </span>
                            </div>
                            <p className="alerta-mensaje">{r.hora_texto}</p>
                        </div>
                        <BotonAccion
                            clase="btn-borrar"
                            icono={borrarIcono}
                            titulo="Cancelar recordatorio"
                            onClick={(e) => { e.stopPropagation(); return onCancelar(r); }}
                        />
                    </div>
                ))}
            </div>
        </section>
    );
}

// Tabla "Programados" de la página Alertas (mismas clases que la tabla de alertas)
export function ProgramadosTabla({ recordatorios, onCancelar }) {
    if (!recordatorios.length) return null;

    return (
        <div className="table-responsive" style={{ marginBottom: "1.5rem" }}>
            <h3 className="form-title">Programados ({recordatorios.length})</h3>
            <table className="table">
                <thead>
                    <tr>
                        <th>Recordatorio</th><th>Cuándo</th><th>Falta</th><th>Acciones</th>
                    </tr>
                </thead>
                <tbody>
                    {recordatorios.map((r) => (
                        <tr key={r.id}>
                            <td>{r.titulo}</td>
                            <td>{r.hora_texto}</td>
                            <td>{formatearRestante(r.restante)}</td>
                            <td>
                                <div className="btn-container__acciones">
                                    <BotonAccion
                                        clase="btn-borrar"
                                        icono={borrarIcono}
                                        titulo="Cancelar recordatorio"
                                        onClick={() => onCancelar(r)}
                                    />
                                </div>
                            </td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
}
