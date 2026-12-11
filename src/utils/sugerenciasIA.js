// Preguntas rápidas del chat MANTIA IA según la pantalla en la que está el usuario.
// La IA ya sabe qué máquina, equipo o medición está abierta (se lo dice el backend),
// por eso aquí basta con decir "esta máquina", "este equipo", etc.
//
// Para agregar sugerencias a una pantalla nueva, añade una entrada a REGLAS.
// La primera regla cuyo patrón coincida con la ruta es la que se usa.
// Un chip puede ser un texto o { texto, permiso } / { texto, roles }: así cada rol solo ve
// preguntas sobre lo que puede hacer (por ejemplo, el Visitante no ve "¿Cómo registro...?").

const normalizarRuta = (ruta = '') => String(ruta).trim().replace(/[?#].*$/, '').replace(/\/+$/, '') || '/';

const ADMINISTRADORES = ['Superadministrador', 'Jefe de mina'];

const REGLAS = [
    {
        patron: /^\/machines\/cardMachine\/\d+(?:\/.*)?$/i,
        chips: ['¿Qué riesgo de falla tiene esta máquina?', '¿Cuándo se usó esta máquina?', { texto: '¿Tiene inspecciones?', permiso: 'inspection.view' }, { texto: '¿Cómo registro su uso diario?', permiso: 'daily-use.create' }],
    },
    {
        patron: /^\/equipment\/cardequipment\/\d+(?:\/.*)?$/i,
        chips: ['¿En qué estado está este equipo?', { texto: '¿Cuándo fue su última inspección?', permiso: 'inspection.view' }],
    },
    {
        patron: /^\/gases\/gas_format\/\d+(?:\/.*)?$/i,
        chips: ['¿Esta medición tiene gases fuera de rango?', '¿Cuáles son los límites permitidos?'],
    },
    {
        patron: /^\/gases/i,
        chips: ['¿Hay gases fuera de rango?', 'Última medición de gases', '¿Cuáles son los límites permitidos?'],
    },
    {
        patron: /^\/(consumables|noconsumables)\/tools\/types/i,
        chips: ['¿Qué herramientas tienen stock bajo?', '¿Qué categorías de herramientas hay?'],
    },
    {
        patron: /^\/(consumables|noconsumables)\/tools/i,
        chips: ['¿Cuáles de estas herramientas tienen stock bajo?', '¿Cuántas están en mal estado?'],
    },
    {
        patron: /^\/machines/i,
        chips: [{ texto: '¿Qué máquinas podrían fallar pronto?', permiso: 'machine.view' }, { texto: '¿Qué máquinas faltan por inspeccionar?', permiso: 'inspection.view' }, { texto: '¿Cómo registro una máquina?', permiso: 'machine.create' }],
    },
    {
        patron: /^\/equipment/i,
        chips: ['Equipos en mantenimiento', { texto: '¿Cómo registro un equipo?', permiso: 'equipment.create' }],
    },
    {
        patron: /^\/ubications/i,
        chips: ['¿Qué hay en el Almacén Central?', '¿Qué ubicaciones tienen más activos?'],
    },
    {
        patron: /^\/alerts/i,
        chips: ['¿Tengo alertas graves sin atender?', 'Resume mis alertas recientes'],
    },
    {
        patron: /^\/profile/i,
        chips: ['¿Qué puedo hacer en MANTIA?', { texto: '¿Hay solicitudes de cuenta pendientes?', roles: ADMINISTRADORES }, { texto: '¿Cómo apruebo una cuenta?', roles: ADMINISTRADORES }],
    },
];

// Panel de control y cualquier otra pantalla: cambian según lo que el rol puede ver
const POR_DEFECTO = [
    '¿Qué hay para hoy?',
    { texto: '¿Hay gases fuera de rango?', permiso: 'gas-measurements.view' },
    { texto: '¿Qué herramientas tienen poco stock?', permiso: 'tool.view' },
    { texto: '¿Qué falta por inspeccionar?', permiso: 'inspection.view' },
    { texto: '¿Qué podría fallar pronto?', permiso: 'machine.view' },
    '¿Qué puedo hacer en MANTIA?',
];
const MAXIMO_CHIPS = 3;

/**
 * Sugerencias para la pantalla actual, solo las que el usuario puede usar.
 * acceso = { tienePermiso(permiso), tieneRol(roles) } (de useAuth); sin acceso se muestran las de texto simple.
 */
export function sugerenciasPorPantalla(ruta = '', acceso = {}) {
    const rutaNormalizada = normalizarRuta(ruta);
    const chips = REGLAS.find((regla) => regla.patron.test(rutaNormalizada))?.chips ?? POR_DEFECTO;
    const sirve = (chip) => {
        if (typeof chip === 'string') return true;
        if (chip.permiso) return Boolean(acceso.tienePermiso?.(chip.permiso));
        if (chip.roles) return Boolean(acceso.tieneRol?.(...chip.roles));
        return true;
    };
    const visibles = chips.filter(sirve).map((chip) => (typeof chip === 'string' ? chip : chip.texto));
    return (visibles.length ? visibles : ['¿Qué hay para hoy?', '¿Qué puedo hacer en MANTIA?']).slice(0, MAXIMO_CHIPS);
}

// Rutas internas a las que la IA puede enlazar. Cualquier otra se muestra como texto normal.
// Deben coincidir con ContextoPantalla::RUTAS del backend y con las rutas de main.jsx.
// (Quién puede entrar a cada una lo decide el backend por rol/permiso, ver ContextoPantalla.)
const RUTAS_PERMITIDAS = [
    /^\/(dashboard|machines|equipment|ubications|dailyuse|inspection|inspections|preoperational|gases|alerts|admin|help|about)(?:\/.*)?$/i,
    /^\/machines\/categoriesmachines(?:\/.*)?$/i,
    /^\/ubications\/categoriesubications(?:\/.*)?$/i,
    /^\/(consumables|noconsumables)\/tools(?:\/.*)?$/i,
    /^\/(consumables|noconsumables)\/tools\/types(?:\/.*)?$/i,
    /^\/gases\/compare_gases(?:\/.*)?$/i,
    /^\/machines\/cardMachine\/\d+(?:\/.*)?$/i,
    /^\/equipment\/cardequipment\/\d+(?:\/.*)?$/i,
    /^\/gases\/gas_format\/\d+(?:\/.*)?$/i,
];

// Enlace especial: en el chat no navega, descarga el manual en PDF (ver IAMantia.jsx).
export const ENLACE_PDF_MANUAL = '/manual/pdf';

export function esRutaPermitida(ruta = '') {
    if (ruta === ENLACE_PDF_MANUAL) return true;
    const rutaNormalizada = normalizarRuta(ruta);
    return RUTAS_PERMITIDAS.some((patron) => patron.test(rutaNormalizada));
}