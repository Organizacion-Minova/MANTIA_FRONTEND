// Búsqueda en texto libre para el manual y la ayuda.
// - Ignora tildes, mayúsculas, signos y palabras vacías ("cómo", "una", "de"...).
// - Une singular/plural y conjugaciones: "registro", "registrar" y "registrando" coinciden.
// - Coincide mientras se escribe ("herram" encuentra "herramientas").
// - Entiende sinónimos ("clave" encuentra "contraseña", "descargar" encuentra "exportar").
// - Corrige errores de tipeo pequeños ("contrasña", "maqina").
// - Ordena por relevancia según el campo donde aparece cada palabra.

export const normalizar = (texto = "") =>
    String(texto).toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");

const PALABRAS_VACIAS = new Set([
    "a", "al", "algo", "algun", "alguna", "ante", "aqui", "asi", "cada", "como", "con", "cual", "cuales",
    "cuando", "de", "debo", "del", "desde", "donde", "el", "ella", "en", "entre", "es", "esa", "ese", "eso",
    "esta", "estan", "este", "esto", "estoy", "hace", "hacer", "hago", "hay", "la", "las", "le", "les", "lo",
    "los", "me", "mi", "mis", "muy", "necesito", "no", "nos", "o", "otra", "otro", "para", "pero", "poder",
    "por", "porque", "puede", "pueden", "puedo", "que", "quiero", "se", "ser", "si", "sin", "sobre", "son",
    "su", "sus", "nuevo", "nueva", "nuevos", "nuevas", "tambien", "te", "tengo", "ti", "tu", "tus", "u", "un", "una", "unas", "uno", "unos", "y", "ya", "yo",
]);

// Grupos de palabras que significan lo mismo dentro de MANTIA
const GRUPOS_SINONIMOS = [
    ["contrasena", "clave", "password"],
    ["crear", "creo", "crea", "cree", "registrar", "agregar", "anadir", "insertar"],
    ["editar", "modificar", "actualizar", "cambiar", "corregir"],
    ["eliminar", "borrar", "quitar", "suprimir"],
    ["exportar", "descargar", "bajar", "imprimir"],
    ["ingresar", "entrar", "iniciar", "login", "acceder", "acceso"],
    ["salir", "cerrar", "logout"],
    ["buscar", "filtrar", "encontrar", "buscador", "filtro"],
    ["usuario", "cuenta", "persona"],
    ["alerta", "notificacion", "aviso", "campana"],
    ["inspeccion", "revision", "chequeo", "preoperacional"],
    ["ubicacion", "lugar", "sitio", "bodega", "almacen", "bocamina"],
    ["copia", "respaldo", "backup"],
    ["reporte", "informe", "excel"],
    ["olvidar", "recuperar", "restablecer"],
    ["rol", "permiso", "privilegio"],
    ["perfil", "datos"],
    ["gas", "medicion", "medidor", "medir", "mide", "mido"],
    ["maquina", "maquinaria", "vehiculo"],
    ["categoria", "tipo", "clasificacion"],
    ["inactivo", "desactivar", "deshabilitar", "inhabilitar"],
    ["activo", "activar", "habilitar"],
    ["aprobar", "solicitud", "autorizar"],
];

const SUFIJOS = [
    "amientos", "imientos", "amiento", "imiento", "aciones", "iciones", "adoras", "adores", "acion", "icion",
    "adora", "ador", "ando", "iendo", "ados", "adas", "idos", "idas", "ado", "ada", "ido", "ida",
    "ar", "er", "ir", "es", "os", "as", "o", "a", "e", "s",
];

// Raíz sencilla en español: "herramientas" -> "herramient", "ubicaciones" -> "ubic"
// En MANTIA "registro" es un formato guardado, no el verbo "registrar"
const RAICES_PROPIAS = new Map([["registro", "registro"], ["registros", "registro"]]);

export function raiz(palabra) {
    if (RAICES_PROPIAS.has(palabra)) return RAICES_PROPIAS.get(palabra);
    if (palabra.length <= 4) return palabra;
    for (const s of SUFIJOS) {
        if (palabra.length - s.length >= 4 && palabra.endsWith(s)) return palabra.slice(0, -s.length);
    }
    return palabra;
}

// Sinónimos de un solo sentido: "¿cómo registro una herramienta?" busca también "crear" y "agregar",
// pero buscar "crear" no trae los registros guardados.
const SINONIMOS_DE_IDA = new Map([
    ["registro", ["registrar", "crear", "agregar"]],
    ["registros", ["registrar", "crear", "agregar"]],
]);

const SINONIMOS = new Map();
GRUPOS_SINONIMOS.forEach((grupo) => {
    const raices = grupo.map(raiz);
    raices.forEach((r) => SINONIMOS.set(r, [...new Set([...(SINONIMOS.get(r) ?? []), ...raices])]));
});

const PALABRA = /[\p{L}\p{N}]+/gu;
export const palabrasDe = (texto) => normalizar(texto).match(PALABRA) ?? [];

function distancia(a, b, maximo) {
    if (Math.abs(a.length - b.length) > maximo) return maximo + 1;
    let previa = Array.from({ length: b.length + 1 }, (_, i) => i);
    for (let i = 1; i <= a.length; i++) {
        const fila = [i];
        let menor = i;
        for (let j = 1; j <= b.length; j++) {
            fila[j] = Math.min(previa[j] + 1, fila[j - 1] + 1, previa[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
            menor = Math.min(menor, fila[j]);
        }
        if (menor > maximo) return maximo + 1;
        previa = fila;
    }
    return previa[b.length];
}

const toleranciaTipeo = (palabra) => (palabra.length >= 8 ? 2 : palabra.length >= 5 ? 1 : 0);

// ¿La palabra del texto corresponde al término buscado? Devuelve la fuerza (0 = no).
function fuerza(termino, palabra) {
    const r = raiz(palabra);
    let mejor = 0;
    for (const alt of termino.alternativas) {
        let f = 0;
        if (r === alt.raiz || palabra === alt.palabra) f = 1;
        // Coincidir por el comienzo solo con lo que escribió la persona, no con sus sinónimos
        else if (alt.propia && alt.palabra.length >= 3 && palabra.startsWith(alt.palabra)) f = 0.9;
        if (f) mejor = Math.max(mejor, f * alt.peso);
        if (mejor === 1) break;
    }
    return mejor;
}

function crearTermino(palabra, peso = 1) {
    const r = raiz(palabra);
    const alternativas = [{ palabra, raiz: r, peso, propia: true }];
    const extra = (SINONIMOS_DE_IDA.get(palabra) ?? []).map(raiz);
    new Set([...(SINONIMOS.get(r) ?? []), ...extra]).forEach((s) => {
        if (s !== r) alternativas.push({ palabra: s, raiz: s, peso: peso * 0.75 });
    });
    return { original: palabra, alternativas };
}

/**
 * Prepara los documentos para buscar.
 * campos(doc) devuelve [{ texto, peso }]; el título debería pesar más que el cuerpo.
 */
export function crearBuscador(documentos, campos) {
    const vocabulario = new Set();
    const formas = new Map(); // "contrasena" -> "contraseña", para mostrar la corrección con tildes
    const indice = documentos.map((doc) => {
        const lista = campos(doc).filter((c) => c.texto).map((c) => {
            const palabras = palabrasDe(c.texto);
            const originales = String(c.texto).toLowerCase().match(PALABRA) ?? [];
            palabras.forEach((p, i) => {
                vocabulario.add(p);
                if (!formas.has(p) && originales.length === palabras.length) formas.set(p, originales[i]);
            });
            return { peso: c.peso, palabras, plano: palabras.join(" ") };
        });
        return { doc, campos: lista };
    });

    const existe = (termino) => indice.some((d) => d.campos.some((c) => c.palabras.some((p) => fuerza(termino, p) > 0)));

    // Busca la palabra del vocabulario más parecida a un término mal escrito
    const corregir = (palabra) => {
        const maximo = toleranciaTipeo(palabra);
        if (!maximo) return null;
        let mejor = null;
        let mejorDistancia = maximo + 1;
        vocabulario.forEach((v) => {
            if (v.length < 4) return;
            // La primera letra casi nunca se equivoca: evita "cerrar" -> "correr"
            if (v[0] !== palabra[0]) return;
            const d = distancia(palabra, v, maximo);
            if (d < mejorDistancia || (d === mejorDistancia && mejor && v.length < mejor.length)) {
                mejor = v;
                mejorDistancia = d;
            }
        });
        return mejorDistancia <= maximo ? mejor : null;
    };

    return function buscar(consulta) {
        // "¿cómo registro una máquina?": ahí "registro" es el verbo registrar, no un registro guardado
        const todas = palabrasDe(consulta).map((p, i, lista) => {
            if (p !== "registro" && p !== "registra") return p;
            const antes = lista[i - 1];
            const despues = lista[i + 1];
            return ["como", "yo", "donde", "quiero", "puedo", "se"].includes(antes) || ["un", "una", "unos", "unas", "el", "la", "los", "las", "mi"].includes(despues)
                ? "registrar"
                : p;
        });
        if (todas.length === 0) return null;

        // Si todo son palabras vacías ("como"), se buscan igual
        let palabras = todas.filter((p) => !PALABRAS_VACIAS.has(p));
        if (palabras.length === 0) palabras = todas;
        palabras = [...new Set(palabras)];

        const correcciones = [];
        const terminos = palabras.map((p) => {
            const termino = crearTermino(p);
            // Números y palabras conocidas (sinónimos) no se "corrigen"
            if (/^\d+$/.test(p) || SINONIMOS.has(raiz(p)) || SINONIMOS_DE_IDA.has(p) || existe(termino)) return termino;
            const corregida = corregir(p);
            if (!corregida) return termino;
            correcciones.push({ original: p, corregida: formas.get(corregida) ?? corregida });
            const nuevo = crearTermino(corregida, 0.9);
            nuevo.original = p;
            return nuevo;
        });

        const frase = palabras.join(" ");
        const minimo = terminos.length <= 2 ? terminos.length : Math.ceil(terminos.length * 0.6);

        const puntuados = indice.map(({ doc, campos: lista }) => {
            let puntaje = 0;
            let encontrados = 0;
            // posiciones[campo][termino] = lugares donde aparece, para premiar palabras juntas
            const posiciones = lista.map(() => terminos.map(() => []));
            terminos.forEach((t, it) => {
                let mejor = 0;
                lista.forEach((c, ic) => {
                    let veces = 0;
                    let f = 0;
                    c.palabras.forEach((p, ip) => {
                        const x = fuerza(t, p);
                        if (x) { veces++; f = Math.max(f, x); posiciones[ic][it].push(ip); }
                    });
                    if (f) mejor = Math.max(mejor, c.peso * f + Math.min(veces - 1, 4) * 0.15 * c.peso);
                });
                if (mejor) { encontrados++; puntaje += mejor; }
            });
            // Todas las palabras cerca unas de otras en el mismo campo ("crear una máquina")
            if (terminos.length > 1) {
                lista.forEach((c, ic) => {
                    const listas = posiciones[ic];
                    if (listas.some((l) => l.length === 0)) return;
                    const cerca = listas[0].some((p0) => listas.every((l) => l.some((p) => Math.abs(p - p0) <= terminos.length + 3)));
                    // Una frase que dice justo lo buscado pesa aunque esté en el texto ("Para crear una máquina...")
                    if (cerca) puntaje += Math.max(c.peso, 3) * 1.5;
                });
            }
            lista.forEach((c) => {
                if (c.plano === frase) puntaje += c.peso * 4; // el título es justo lo buscado
                else if (terminos.length > 1 && c.plano.includes(frase)) puntaje += c.peso * 2;
            });
            return { doc, puntaje, encontrados };
        }).filter((r) => r.encontrados > 0);

        const ordenar = (a, b) => b.encontrados - a.encontrados || b.puntaje - a.puntaje;
        let resultados = puntuados.filter((r) => r.encontrados >= minimo).sort(ordenar);
        // Solo lo concreto: fuera las secciones que apenas mencionan las palabras de pasada
        const tope = resultados[0]?.puntaje ?? 0;
        resultados = resultados.filter((r, i) => i === 0 || r.puntaje >= tope * 0.5);
        // Sin coincidencias completas: se muestran las más parecidas y se avisa
        const parcial = resultados.length === 0 && puntuados.length > 0;
        if (parcial) resultados = puntuados.sort(ordenar).slice(0, 10);

        return { resultados, terminos, correcciones, parcial };
    };
}

// ¿Esta palabra coincide con la búsqueda?
export function coincideAlguno(terminos, palabra) {
    if (!terminos?.length) return false;
    const n = normalizar(palabra);
    return terminos.some((t) => fuerza(t, n) > 0);
}

// Fragmento corto del texto alrededor de la primera coincidencia
export function fragmento(texto, terminos, largo = 150) {
    const limpio = String(texto ?? "").replaceAll("**", "").replace(/\s+/g, " ").trim();
    let inicio = 0;
    for (const m of limpio.matchAll(PALABRA)) {
        if (coincideAlguno(terminos, m[0])) { inicio = m.index; break; }
    }
    const desde = Math.max(0, inicio - Math.floor(largo / 3));
    let corte = limpio.slice(desde, desde + largo);
    if (desde > 0) corte = "…" + corte.replace(/^\S*\s/, "");
    if (desde + largo < limpio.length) corte = corte.replace(/\s\S*$/, "") + "…";
    return corte;
}
