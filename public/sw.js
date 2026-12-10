// Service worker de MANTIA: permite abrir la página sin internet (modo sin conexión).
// Solo guarda la "cáscara" de la aplicación (HTML, JS, CSS, imágenes).
// Los datos de la API NO pasan por aquí: los maneja src/offline/sincronizacion.js.
const VERSION = "mantia-shell-v1";

self.addEventListener("install", (evento) => {
    evento.waitUntil(caches.open(VERSION).then((cache) => cache.addAll(["/", "/index.html"])).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (evento) => {
    evento.waitUntil(
        caches.keys()
            .then((claves) => Promise.all(claves.filter((c) => c !== VERSION).map((c) => caches.delete(c))))
            .then(() => self.clients.claim()),
    );
});

self.addEventListener("fetch", (evento) => {
    const { request } = evento;
    const url = new URL(request.url);

    // Solo GET del mismo sitio; nunca la API, la sesión ni otras páginas
    if (request.method !== "GET" || url.origin !== self.location.origin) return;
    if (url.pathname.startsWith("/api") || url.pathname.startsWith("/sanctum") || url.pathname.startsWith("/storage")) return;

    // Páginas: primero internet; sin internet, la última versión guardada de la aplicación
    if (request.mode === "navigate") {
        evento.respondWith(
            fetch(request)
                .then((respuesta) => {
                    const copia = respuesta.clone();
                    caches.open(VERSION).then((cache) => cache.put("/index.html", copia));
                    return respuesta;
                })
                .catch(() => caches.match("/index.html")),
        );
        return;
    }

    // Archivos de la aplicación: lo guardado primero (cambian de nombre en cada versión)
    evento.respondWith(
        caches.match(request).then((guardado) => guardado || fetch(request).then((respuesta) => {
            if (respuesta.ok) {
                const copia = respuesta.clone();
                caches.open(VERSION).then((cache) => cache.put(request, copia));
            }
            return respuesta;
        })),
    );
});
