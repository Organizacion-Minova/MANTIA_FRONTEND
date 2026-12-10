// Preferencias visuales que MANTIA IA le pide al navegador (herramienta cambiar_preferencias_visuales).
// Solo se aceptan los valores de esta lista: cualquier otro se ignora.
// Se aplican con el MISMO mecanismo del menú de accesibilidad (AccessibilityPanel escucha el evento).

const PERMITIDAS = {
    tema: ["claro", "oscuro"],
    tamano_letra: ["normal", "grande", "muy_grande"],
    alto_contraste: "bool",
    reducir_animaciones: "bool",
    restablecer: "bool",
};

// Clave por usuario en localStorage
export const clavePreferencias = (idUsuario) => `mantia:prefs:${idUsuario}`;

export function limpiarPreferencias(preferencias) {
    if (!preferencias || typeof preferencias !== "object") return {};

    const limpias = {};
    for (const [clave, permitidos] of Object.entries(PERMITIDAS)) {
        if (!(clave in preferencias)) continue;
        const valor = preferencias[clave];

        if (permitidos === "bool") {
            if (typeof valor === "boolean") limpias[clave] = valor;
        } else if (permitidos.includes(valor)) {
            limpias[clave] = valor;
        }
    }
    return limpias;
}

// Recibe el "accion_cliente" de la respuesta del chat y se lo pasa al menú de accesibilidad
export function aplicarAccionCliente(accion) {
    if (accion?.tipo !== "preferencias_visuales") return false;

    const preferencias = limpiarPreferencias(accion.preferencias);
    if (Object.keys(preferencias).length === 0) return false;

    window.dispatchEvent(new CustomEvent("accesibilidad:aplicar", { detail: preferencias }));
    return true;
}

export function leerPreferencias(clave) {
    try {
        const guardadas = localStorage.getItem(clave);
        return guardadas ? JSON.parse(guardadas) : null;
    } catch {
        return null;
    }
}

export function guardarPreferencias(clave, preferencias) {
    try {
        localStorage.setItem(clave, JSON.stringify(preferencias));
    } catch {
        // Navegador sin espacio o en modo privado: la preferencia se aplica igual, solo no se recuerda
    }
}
