export const PUNTO_POR_TIPO = {
    danger: "punto-rojo",
    warning: "punto-amarillo",
    success: "punto-verde",
    info: "punto-azul",
};

export const ETIQUETAS_CATEGORIA = {
    login: "Inicio de sesión",
    logout: "Cierre de sesión",
    maquina: "Máquina",
    equipo: "Equipo",
    herramienta: "Herramienta",
    ubicacion: "Ubicación",
    categoria: "Categoría",
    inspeccion: "Inspección",
    gas: "Medición de gas",
    uso_diario: "Uso diario",
    usuario: "Usuarios y roles",
    backup: "Copias de seguridad",
    recordatorio: "Recordatorio",
};

// Estados de la base de datos => texto para el usuario
const ESTADOS = {
    active: "Activo",
    inactive: "Inactivo",
    maintenance: "En mantenimiento",
    approved: "Aprobado",
    pending: "Pendiente",
    rejected: "Rechazado",
};

// Traduce el estado en alertas guardadas antes de la corrección
function traducirMensaje(mensaje = "") {
    return mensaje.replace(
        /(cambió a estado: )(\w+)/,
        (_, prefijo, estado) => `${prefijo}${ESTADOS[estado] ?? estado}`
    );
}

// Pantalla por categoría, para alertas que no traen "enlace" (las guardadas antes del cambio)
const RUTA_POR_CATEGORIA = {
    gas: "/gases",
    maquina: "/machines",
    herramienta: "/consumables/tools",
    ubicacion: "/ubications",
    uso_diario: "/dailyuse",
};

// Solo rutas internas de MANTIA ("/machines/..."), nunca otra página
const esRutaInterna = (ruta) => typeof ruta === "string" && /^\/(?!\/)[\w\-/]*$/.test(ruta);

// Pantalla a la que lleva una alerta al hacer clic (null si no lleva a ninguna, ej: inicio de sesión)
export function rutaDeAlerta(notificacion) {
    if (esRutaInterna(notificacion?.enlace)) return notificacion.enlace;
    return RUTA_POR_CATEGORIA[notificacion?.categoria] ?? null;
}

function formatearHora(fechaISO) {
    const diffMs = Date.now() - new Date(fechaISO).getTime();
    const minutos = Math.floor(diffMs / 60000);
    if (minutos < 1) return "Ahora";
    if (minutos < 60) return `${minutos} min`;
    const horas = Math.floor(minutos / 60);
    if (horas < 24) return `${horas} h`;
    return `${Math.floor(horas / 24)} d`;
}

// Convierte un registro de la tabla `notifications` de Laravel
// al formato que usan los componentes visuales.
export function mapearNotificacionBackend(registro) {
    const { tipo: categoria, mensaje, nivel, enlace } = registro.data;

    return {
        id: registro.id,
        tipo: nivel, // 'info' | 'warning' | 'danger'
        titulo: ETIQUETAS_CATEGORIA[categoria] ?? "Notificación del sistema",
        mensaje: traducirMensaje(mensaje ?? "Se generó una notificación del sistema."),
        categoria,
        enlace: enlace ?? null, // pantalla exacta (ej: /machines/cardMachine/5)
        fecha: registro.created_at,
        hora: formatearHora(registro.created_at),
        leida: registro.read_at !== null,
    };
}