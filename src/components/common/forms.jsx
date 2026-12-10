import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { PhotoIcon, XMarkIcon } from '@heroicons/react/24/solid';
import { ChevronDownIcon } from '@heroicons/react/16/solid';
import { Boton, BotonAccion } from '../../components/common/Button.jsx';
import '../../styles/Form/form.css';
import BorrarIcono from '../../assets/icons/borrar.svg';

// Base del formulario
export function Form({ titulo, descripcion, onSubmit, onCancel, onDiscard, children, textoBoton = "Guardar", textoBotonCargando = "Guardando...", textoBotonDescartar = "Descartar borrador", iconoBoton = "fa-solid fa-floppy-disk", tituloBoton = "Guardar", noValidate = false, overlayClassName = "" }) {
    // Evita que varios clics en "Guardar" manden la misma petición varias veces:
    // mientras el guardado anterior no termina, los demás envíos se ignoran.
    // Se usa un ref porque el estado no alcanza a cambiar entre dos clics muy seguidos.
    const enviandoRef = useRef(false);
    const [enviando, setEnviando] = useState(false);
    const manejarEnvio = async (e) => {
        if (enviandoRef.current) {
            e.preventDefault();
            return;
        }
        enviandoRef.current = true;
        setEnviando(true);
        try {
            await onSubmit?.(e);
        } finally {
            enviandoRef.current = false;
            setEnviando(false);
        }
    };

        

    return (
        <div className={`form-modal-overlay ${overlayClassName}`.trim()}>
            <form onSubmit={manejarEnvio} className="form-container" onClick={(e) => e.stopPropagation()} noValidate={noValidate}>
                {onCancel && (
                <button
                    type="button"
                    onClick={onCancel}
                    className="form-cancel-btn"
                    title="Cancelar"
                >
                    <span className="sr-only">Cancelar</span>
                    <XMarkIcon className="form-cancel-icon" aria-hidden="true" />
                </button>
                )}

                <div className="form-body-wrapper">
                    <div className="form-header-section">
                        {titulo && <h2 className="form-title">{titulo}</h2>}
                        {descripcion && <p className="form-description">{descripcion}</p>}

                        <div className="form-grid">
                        {children}
                        </div>
                    </div>
                </div>

                <div className="form-actions">
                      {onDiscard && (
                        <BotonAccion
                            texto={textoBotonDescartar}
                            icono={BorrarIcono}
                            clase="btn-borrar"
                            onClick={onDiscard}
                            disabled={enviando}
                            titulo="Descartar borrador"
                            type="button"
                            
                        />
                    )}
                    <Boton
                        clase="btn-azul"
                        icono={iconoBoton}
                        texto={enviando ? textoBotonCargando : textoBoton}
                        titulo={tituloBoton}
                        disabled={enviando}
                        loading={enviando}
                    />
                </div>
            </form>
        </div>
    );
}

// Campo de texto
export function Text({ label, id, name, type = "text", placeholder, value, onChange, prefix, required = false, disabled, min, max, step, maxLength }) {
    return (
        <div className="form-field-wrapper">
            <label htmlFor={id} className="form-label">
                {label} {required && <span className="form-required-star">*</span>}
            </label>
            <div style={{ marginTop: '0.5rem' }}>
                <div className={`form-input-container ${prefix ? 'has-prefix' : ''}`}>
                    {prefix && <div className="form-prefix-text">{prefix}</div>}
                    <input
                        id={id}
                        name={name}
                        type={type}
                        placeholder={placeholder}
                        value={value}
                        onChange={onChange}
                        required={required}
                        disabled={disabled}
                        className={`form-input ${prefix ? 'with-prefix' : ''}`}
                        maxLength={maxLength ?? (type === "text" ? 50 : undefined)}
                        min={min}
                        max={max}
                        step={step}
                    />
                </div>
            </div>
        </div>
    );
}

// Textarea
export function Textarea({ label, id, name, rows = 3, placeholder, value, onChange, ayuda, required = false, maxLength }) {
    return (
        <div className="form-field-wrapper">
            <label htmlFor={id} className="form-label">
                {label} {required && <span className="form-required-star">*</span>}
            </label>
            <div style={{ marginTop: '0.5rem' }}>
                <textarea
                id={id}
                name={name}
                rows={rows}
                placeholder={placeholder}
                value={value}
                onChange={onChange}
                className="form-textarea"
                required={required}
                maxLength={maxLength}
                />
            </div>
            {ayuda && <p className="form-help-text">{ayuda}</p>}
        </div>
    );
}

// Select
export function Select({ label, id, name, value, onChange, opciones = [], required = false, disabled = false }) {
    const [abierto, setAbierto] = useState(false);
    const [busqueda, setBusqueda] = useState("");
    const [indiceActivo, setIndiceActivo] = useState(0);
    const [posicionMenu, setPosicionMenu] = useState(null);
    const contenedorRef = useRef(null);
    const botonRef = useRef(null);
    const menuRef = useRef(null);
    const busquedaRef = useRef(null);

    const obtenerValor = (opcion) => typeof opcion === "object" ? opcion.valor : opcion;
    const obtenerEtiqueta = (opcion) => typeof opcion === "object" ? opcion.etiqueta : opcion;
    const normalizarTexto = (texto) => String(texto ?? "")
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLocaleLowerCase();
    const opcionesFiltradas = opciones
        .map((opcion, indice) => ({ opcion, indice }))
        .filter(({ opcion }) => normalizarTexto(obtenerEtiqueta(opcion)).includes(normalizarTexto(busqueda)));
    const opcionSeleccionada = opciones.find(
        (opcion) => String(obtenerValor(opcion) ?? "") === String(value ?? "")
    );

    useEffect(() => {
        if (abierto) busquedaRef.current?.focus();
    }, [abierto]);

    useLayoutEffect(() => {
        if (!abierto) return undefined;

        const posicionarMenu = () => {
            const boton = botonRef.current;
            if (!boton) return;

            const rect = boton.getBoundingClientRect();
            const margen = 8;
            const espacioAbajo = window.innerHeight - rect.bottom - 4;
            const espacioArriba = rect.top - 4;
            const abrirArriba = espacioAbajo < 248 && espacioArriba > espacioAbajo;
            const espacioDisponible = Math.max(0, abrirArriba ? espacioArriba : espacioAbajo);
            const ancho = Math.min(rect.width, window.innerWidth - margen * 2);

            setPosicionMenu({
                position: "fixed",
                top: abrirArriba ? "auto" : rect.bottom + 4,
                bottom: abrirArriba ? window.innerHeight - rect.top + 4 : "auto",
                left: Math.max(margen, Math.min(rect.left, window.innerWidth - ancho - margen)),
                width: ancho,
                zIndex: 10002,
                "--form-select-options-max-height": `${Math.max(0, espacioDisponible - 52)}px`,
            });
        };

        posicionarMenu();
        document.addEventListener("scroll", posicionarMenu, true);
        window.addEventListener("resize", posicionarMenu);

        return () => {
            document.removeEventListener("scroll", posicionarMenu, true);
            window.removeEventListener("resize", posicionarMenu);
        };
    }, [abierto]);

    useEffect(() => {
        if (!abierto) return undefined;

        const cerrarAlHacerClicFuera = (event) => {
            if (
                !contenedorRef.current?.contains(event.target) &&
                !menuRef.current?.contains(event.target)
            ) {
                setAbierto(false);
            }
        };
        document.addEventListener("mousedown", cerrarAlHacerClicFuera);
        return () => document.removeEventListener("mousedown", cerrarAlHacerClicFuera);
    }, [abierto]);

    const abrir = () => {
        if (disabled) return;
        setBusqueda("");
        setIndiceActivo(Math.max(0, opciones.findIndex(
            (opcion) => String(obtenerValor(opcion) ?? "") === String(value ?? "")
        )));
        setAbierto(true);
    };

    const seleccionar = (opcion) => {
        const nuevoValor = String(obtenerValor(opcion) ?? "");
        onChange?.({
            target: { id, name, value: nuevoValor },
            currentTarget: { id, name, value: nuevoValor },
        });
        setAbierto(false);
        setBusqueda("");
        botonRef.current?.focus();
    };

    const manejarTeclaBusqueda = (event) => {
        if (event.key === "Escape") {
            setAbierto(false);
            botonRef.current?.focus();
        } else if (event.key === "ArrowDown") {
            event.preventDefault();
            setIndiceActivo((indice) => Math.min(indice + 1, opcionesFiltradas.length - 1));
        } else if (event.key === "ArrowUp") {
            event.preventDefault();
            setIndiceActivo((indice) => Math.max(indice - 1, 0));
        } else if (event.key === "Enter") {
            event.preventDefault();
            if (opcionesFiltradas[indiceActivo]) {
                seleccionar(opcionesFiltradas[indiceActivo].opcion);
            }
        }
    };

    return (
        <div className="form-field-wrapper">
            {label && (
                <label htmlFor={id} className="form-label">
                    {label} {required && <span className="form-required-star">*</span>}
                </label>
            )}
            <div
                ref={contenedorRef}
                style={{ marginTop: '0.5rem' }}
                className={`form-select-wrapper ${abierto ? "is-open" : ""}`}
            >
                <select
                    id={id ? `${id}-native` : undefined}
                    name={name}
                    value={value}
                    onChange={() => {}}
                    required={required}
                    disabled={disabled}
                    className="sr-only"
                    aria-hidden="true"
                    tabIndex={-1}
                >
                {opciones.map((op, idx) => (
                    <option key={idx} value={obtenerValor(op)}>
                    {obtenerEtiqueta(op)}
                    </option>
                ))}
                </select>
                <button
                    ref={botonRef}
                    id={id}
                    type="button"
                    className="form-select"
                    aria-haspopup="listbox"
                    aria-expanded={abierto}
                    aria-controls={id ? `${id}-listbox` : undefined}
                    aria-required={required}
                    disabled={disabled}
                    onClick={() => abierto ? setAbierto(false) : abrir()}
                >
                    <span>{opcionSeleccionada ? obtenerEtiqueta(opcionSeleccionada) : ""}</span>
                    <ChevronDownIcon aria-hidden="true" className="form-select-icon" />
                </button>
                {abierto && posicionMenu && createPortal(
                    <div
                        ref={menuRef}
                        className="form-select-menu form-select-menu--portal"
                        style={posicionMenu}
                    >
                        <input
                            ref={busquedaRef}
                            type="search"
                            className="form-select-search"
                            placeholder="Buscar..."
                            aria-label={`Buscar ${label || "opciones"}`}
                            value={busqueda}
                            onChange={(event) => {
                                setBusqueda(event.target.value);
                                setIndiceActivo(0);
                            }}
                            onKeyDown={manejarTeclaBusqueda}
                        />
                        <div id={id ? `${id}-listbox` : undefined} className="form-select-options" role="listbox">
                            {opcionesFiltradas.length > 0 ? opcionesFiltradas.map(({ opcion, indice }, indiceFiltrado) => {
                                const valorOpcion = obtenerValor(opcion);
                                const etiquetaOpcion = obtenerEtiqueta(opcion);
                                const activa = indiceFiltrado === indiceActivo;
                                return (
                                    <button
                                        key={indice}
                                        type="button"
                                        role="option"
                                        aria-selected={String(valorOpcion ?? "") === String(value ?? "")}
                                        className={`form-select-option ${activa ? "is-active" : ""}`}
                                        onMouseEnter={() => setIndiceActivo(indiceFiltrado)}
                                        onClick={() => seleccionar(opcion)}
                                    >
                                        {etiquetaOpcion}
                                    </button>
                                );
                            }) : (
                                <p className="form-select-empty">No se encontraron opciones</p>
                            )}
                        </div>
                    </div>,
                    document.body
                )}
            </div>
        </div>
    );
}

// Carga de archivos
export function Dropzone({
    label,
    id,
    name,
    onChange,
    onFileDrop,
    onRemove,
    preview,
    previewAlt = "Vista previa del archivo",
    previewLabel,
    error,
    ayuda = "PNG, JPG, PDF hasta 10MB",
    required = false,
    accept
}) {
    const inputRef = useRef(null);

    return (
        <div className="form-field-wrapper">
            <label htmlFor={id} className="form-label">
                {label} {required && <span className="form-required-star">*</span>}
            </label>
            <div
                className="form-dropzone-container"
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                    e.preventDefault();
                    onFileDrop?.(e);
                }}
            >
                {preview ? (
                    <div className="form-dropzone-preview">
                        <img src={preview} alt={previewAlt} />
                        <div className="form-dropzone-preview-details">
                            <p>{previewLabel}</p>
                            <label htmlFor={id} className="form-dropzone-label">
                                Cambiar imagen
                            </label>
                        </div>
                        {onRemove && (
                            <button
                                type="button"
                                className="form-dropzone-remove"
                                onClick={() => {
                                    if (inputRef.current) inputRef.current.value = "";
                                    onRemove();
                                }}
                                aria-label="Quitar imagen seleccionada"
                            >
                                <XMarkIcon aria-hidden="true" />
                                Quitar
                            </button>
                        )}
                    </div>
                ) : (
                    <div className="form-dropzone-empty">
                        <PhotoIcon aria-hidden="true" className="form-dropzone-icon" />
                        <div className="form-dropzone-text-group">
                            <label htmlFor={id} className="form-dropzone-label">
                                Subir un archivo
                            </label>
                            <p className="form-dropzone-subtext">o arrastrar y soltar</p>
                        </div>
                    </div>
                )}
                <input
                    ref={inputRef}
                    id={id}
                    name={name}
                    type="file"
                    accept={accept}
                    onChange={onChange}
                    className="sr-only"
                    required={required}
                />
                <p className="form-dropzone-help">{ayuda}</p>
                {error && <p className="form-dropzone-error" role="alert">{error}</p>}
            </div>
        </div>
    );
}

// Checkbox
export function Checkbox({ label, descripcion, id, name, checked, onChange }) {
    return (
        <div className="form-checkbox-field">
            <div className="form-checkbox-container">
                <input
                id={id}
                name={name}
                type="checkbox"
                checked={checked}
                onChange={onChange}
                className="form-checkbox"
                />
            </div>
            <div className="form-checkbox-label-group">
                <label htmlFor={id} className="form-checkbox-label">
                {label}
                </label>
                {descripcion && <p className="form-checkbox-description">{descripcion}</p>}
            </div>
        </div>
    );
}

// Date
export function Date({ label, id, name, value, onChange, required = false }) {
    return (
        <div className="form-field-wrapper">
            <label htmlFor={id} className="form-label">
                {label} {required && <span className="form-required-star">*</span>}
            </label>
            <div style={{ marginTop: '0.5rem' }}>
                <input
                id={id}
                name={name}
                type="date"
                value={value}
                onChange={onChange}
                required={required}
                className="form-input"
                style={{ border: '1px solid #d1d5db' }}
                />
            </div>
        </div>
    );
}

// Time
export function Time({ label, id, name, value, onChange, required = false }) {
    return (
        <div className="form-field-wrapper">
            <label htmlFor={id} className="form-label">
                {label} {required && <span className="form-required-star">*</span>}
            </label>
            <div style={{ marginTop: '0.5rem' }}>
                <input
                id={id}
                name={name}
                type="time"
                value={value}
                onChange={onChange}
                required={required}
                className="form-input"
                style={{ border: '1px solid #d1d5db' }}
                />
            </div>
        </div>
    );
}

// DateTime
export function DateTime({ label, id, name, value, onChange, required = false }) {
    return (
        <div className="form-field-wrapper">
            <label htmlFor={id} className="form-label">
                {label} {required && <span className="form-required-star">*</span>}
            </label>
            <div style={{ marginTop: '0.5rem' }}>
                <input
                id={id}
                name={name}
                type="datetime-local"
                value={value}
                onChange={onChange}
                required={required}
                className="form-input"
                style={{ border: '1px solid #d1d5db' }}
                />
            </div>
        </div>
    );
}

// Selección única
export function Radio({ label, id, name, value, onChange, opciones = [], required = false }) {
    return (
        <div className="form-field-wrapper">
            <label className="form-label">
                {label} {required && <span className="form-required-star">*</span>}
            </label>
            <div className="form-radio-group">
                {opciones.map((op, idx) => {
                    const valorOpcion = typeof op === "object" ? op.valor : op;
                    const etiquetaOpcion = typeof op === "object" ? op.etiqueta : op;
                    return (
                        <div key={idx} className="form-radio-item">
                            <input
                            id={`${id}-${idx}`}
                            name={name}
                            type="radio"
                            value={valorOpcion}
                            checked={value === valorOpcion}
                            onChange={onChange}
                            className="form-radio-input"
                            />
                            <label htmlFor={`${id}-${idx}`} className="form-radio-label">
                            {etiquetaOpcion}
                            </label>
                        </div>
                    );
                })}
            </div>
        </div>
    );
}