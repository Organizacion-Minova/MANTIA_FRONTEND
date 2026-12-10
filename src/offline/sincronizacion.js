// Modo sin conexión de MANTIA.
//
// 1. Consultas (GET): cada respuesta correcta se guarda en este dispositivo. Si después no hay
//    internet, se muestra lo último que se vio en vez de un error.
// 2. Formatos de campo (uso diario, inspecciones, preoperacionales y datos de la medición de gases):
//    si se guardan sin conexión, quedan en una cola en este dispositivo (IndexedDB, que también
//    guarda firmas e imágenes) y se envían solos cuando vuelve la conexión.
// 3. El estado (sin conexión / sincronizando / pendientes) lo muestra IndicadorConexion junto al logo.
//
// Nada de esto se activa con la sesión cerrada: al cerrar sesión se borra lo guardado.

const PREFIJO_CACHE = "mantia:offline:cache:";
const INDICE_CACHE = "mantia:offline:indice";
const MAX_ENTRADAS_CACHE = 80;
const MAX_TAMANO_ENTRADA = 300_000; // caracteres
const BD = "mantia-offline";
const ALMACEN = "cola";

// Lo que se puede guardar sin conexión: solo formatos que se llenan en la mina
const COLA_PERMITIDA = [
    { metodo: "post", patron: /^\/api\/dailyuse$/ },
    { metodo: "post", patron: /^\/api\/inspections$/ },
    { metodo: "post", patron: /^\/api\/machine-records\/[a-z-]+$/ },
    { metodo: "put", patron: /^\/api\/gas-measurements\/(detail|header)\/\d+$/ },
];

// Nunca se guardan: sesión, alertas, IA, descargas
const SIN_CACHE = /\/api\/(session|user|logout|login|notificaciones|recordatorios|ai|admin\/backups|verifica|captcha)|csrf-cookie|\/export\//;

// ------------------------------------------------------------------
// Estado que leen los componentes (useSyncExternalStore)
// ------------------------------------------------------------------

let estado = {
    enLinea: typeof navigator === "undefined" ? true : navigator.onLine,
    sincronizando: false,
    pendientes: 0,
    usandoCopia: false, // se está mostrando información guardada
};
const oyentes = new Set();

function cambiar(parcial) {
    const nuevo = { ...estado, ...parcial };
    if (Object.keys(nuevo).every((k) => nuevo[k] === estado[k])) return;
    estado = nuevo;
    oyentes.forEach((fn) => fn());
}

export const suscribirConexion = (fn) => {
    oyentes.add(fn);
    return () => oyentes.delete(fn);
};
export const obtenerEstadoConexion = () => estado;

function avisar(tipo, mensaje, titulo, duracion) {
    window.dispatchEvent(new CustomEvent("app:toast", { detail: { tipo, mensaje, titulo, duracion } }));
}

function ruta(url = "") {
    return String(url).replace(/^https?:\/\/[^/]+/, "").split("?")[0];
}

export function esErrorDeRed(error) {
    return Boolean(error && !error.response && error.code !== "ERR_CANCELED");
}

// ------------------------------------------------------------------
// Copia de las consultas
// ------------------------------------------------------------------

function leerIndice() {
    try {
        return JSON.parse(localStorage.getItem(INDICE_CACHE)) ?? [];
    } catch {
        return [];
    }
}

export function guardarConsulta(clave, url, datos) {
    if (SIN_CACHE.test(String(url))) return;
    try {
        const texto = JSON.stringify({ datos, guardado: Date.now() });
        if (texto.length > MAX_TAMANO_ENTRADA) return;
        localStorage.setItem(PREFIJO_CACHE + clave, texto);
        const indice = [clave, ...leerIndice().filter((k) => k !== clave)];
        indice.slice(MAX_ENTRADAS_CACHE).forEach((k) => localStorage.removeItem(PREFIJO_CACHE + k));
        localStorage.setItem(INDICE_CACHE, JSON.stringify(indice.slice(0, MAX_ENTRADAS_CACHE)));
    } catch {
        // almacenamiento lleno o bloqueado: se sigue sin copia
    }
    if (estado.usandoCopia) cambiar({ usandoCopia: false });
}

export function leerConsulta(clave) {
    try {
        return JSON.parse(localStorage.getItem(PREFIJO_CACHE + clave))?.datos ?? null;
    } catch {
        return null;
    }
}

export function marcarEnLinea() {
    if (!estado.enLinea) {
        cambiar({ enLinea: true });
        sincronizar();
    }
}

export function marcarUsoDeCopia() {
    cambiar({ enLinea: false, usandoCopia: true });
}

// ------------------------------------------------------------------
// Cola de formatos (IndexedDB)
// ------------------------------------------------------------------

function abrirBd() {
    return new Promise((resolver, rechazar) => {
        if (typeof indexedDB === "undefined") {
            rechazar(new Error("Este navegador no permite guardar sin conexión."));
            return;
        }
        const peticion = indexedDB.open(BD, 1);
        peticion.onupgradeneeded = () => peticion.result.createObjectStore(ALMACEN, { keyPath: "id", autoIncrement: true });
        peticion.onsuccess = () => resolver(peticion.result);
        peticion.onerror = () => rechazar(peticion.error);
    });
}

async function conAlmacen(modo, accion) {
    const bd = await abrirBd();
    return new Promise((resolver, rechazar) => {
        const transaccion = bd.transaction(ALMACEN, modo);
        const resultado = accion(transaccion.objectStore(ALMACEN));
        transaccion.oncomplete = () => {
            bd.close();
            resolver(resultado?.result);
        };
        transaccion.onerror = () => {
            bd.close();
            rechazar(transaccion.error);
        };
    });
}

const listarCola = async () => {
    const todo = await conAlmacen("readonly", (a) => a.getAll());
    return (todo ?? []).filter((item) => item.usuario === usuarioActual);
};
const quitarDeCola = (id) => conAlmacen("readwrite", (a) => a.delete(id));

async function actualizarPendientes() {
    try {
        const cola = await listarCola();
        cambiar({ pendientes: cola.length });
    } catch {
        cambiar({ pendientes: 0 });
    }
}

export function sePuedeEncolar(config = {}, metodo) {
    const destino = ruta(config.url);
    return COLA_PERMITIDA.some((regla) => regla.metodo === metodo && regla.patron.test(destino));
}

// FormData no se puede guardar tal cual: se guarda como lista [campo, valor] (los archivos se conservan)
function empacar(datos) {
    if (typeof FormData !== "undefined" && datos instanceof FormData) {
        return { tipo: "formdata", valor: Array.from(datos.entries()) };
    }
    return { tipo: "texto", valor: typeof datos === "string" ? datos : JSON.stringify(datos ?? {}) };
}

function desempacar(cuerpo) {
    if (cuerpo.tipo === "formdata") {
        const datos = new FormData();
        cuerpo.valor.forEach(([campo, valor]) => datos.append(campo, valor));
        return datos;
    }
    return cuerpo.valor;
}

export async function encolar(config, metodo) {
    if (!usuarioActual) throw new Error("Sin sesión no se puede guardar sin conexión.");
    await conAlmacen("readwrite", (a) => a.add({
        metodo,
        usuario: usuarioActual,
        url: ruta(config.url),
        cuerpo: empacar(config.data),
        creado: Date.now(),
    }));
    cambiar({ enLinea: false });
    await actualizarPendientes();
    avisar(
        "warning",
        "No hay conexión. Lo guardé en este dispositivo y se enviará solo cuando vuelva el internet.",
        "Guardado sin conexión",
        7000,
    );
}

// ------------------------------------------------------------------
// Sincronización
// ------------------------------------------------------------------

let api = null;
let enCurso = null;
let usuarioActual = null; // cada registro se envía solo con la sesión de quien lo llenó

/** AuthContext avisa quién tiene la sesión abierta (null = nadie). */
export function establecerUsuarioOffline(id) {
    usuarioActual = id ?? null;
    actualizarPendientes();
    if (usuarioActual) sincronizar();
}

export async function sincronizar() {
    if (!api || !usuarioActual || enCurso || (typeof navigator !== "undefined" && !navigator.onLine)) return enCurso;

    enCurso = (async () => {
        let cola = [];
        try {
            cola = await listarCola();
        } catch {
            return;
        }
        if (!cola.length) {
            cambiar({ pendientes: 0 });
            return;
        }

        cambiar({ sincronizando: true });
        let enviados = 0;
        try {
            for (const item of cola) {
                try {
                    await api.request({
                        method: item.metodo,
                        url: item.url,
                        data: desempacar(item.cuerpo),
                        headers: item.cuerpo.tipo === "texto" ? { "Content-Type": "application/json" } : undefined,
                        desdeColaOffline: true,
                    });
                    enviados++;
                    await quitarDeCola(item.id);
                } catch (error) {
                    if (esErrorDeRed(error)) {
                        cambiar({ enLinea: false });
                        break; // sigue sin internet: se intenta más tarde
                    }
                    if (error.response?.status === 401 || error.response?.status === 419) break; // sin sesión
                    // El servidor lo rechazó (datos inválidos, sin permiso...): se descarta y se avisa
                    await quitarDeCola(item.id);
                    avisar(
                        "danger",
                        error.response?.data?.message ?? "Un registro guardado sin conexión no se pudo enviar.",
                        "No se pudo sincronizar",
                        8000,
                    );
                }
            }
        } finally {
            await actualizarPendientes();
            cambiar({ sincronizando: false });
        }

        if (enviados > 0) {
            cambiar({ enLinea: true });
            avisar("success", `Se enviaron ${enviados} registro(s) guardados sin conexión.`, "Sincronizado");
            window.dispatchEvent(new Event("notificaciones:actualizar"));
            window.dispatchEvent(new Event("offline:sincronizado"));
        }
    })().finally(() => {
        enCurso = null;
    });

    return enCurso;
}

/**
 * Al cerrar sesión se borran las copias de las consultas. Los formatos que no alcanzaron a
 * enviarse NO se borran: se envían cuando esa misma persona vuelva a iniciar sesión.
 */
export function limpiarDatosOffline() {
    try {
        leerIndice().forEach((k) => localStorage.removeItem(PREFIJO_CACHE + k));
        localStorage.removeItem(INDICE_CACHE);
    } catch {
        // nada que limpiar
    }
    cambiar({ pendientes: 0, usandoCopia: false });
}

/** Se llama una vez desde axios.js. */
export function iniciarModoOffline(instancia) {
    if (api || typeof window === "undefined") return;
    api = instancia;

    window.addEventListener("online", () => {
        cambiar({ enLinea: true });
        sincronizar();
    });
    window.addEventListener("offline", () => cambiar({ enLinea: false }));
    window.setInterval(() => {
        if (navigator.onLine) sincronizar();
    }, 30000);

    actualizarPendientes().then(() => sincronizar());
}
