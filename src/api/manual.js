import api from './axios';

// El servidor ya devuelve solo las secciones que el usuario puede ver.
export async function getManual() {
    const { data } = await api.get('/api/manual');
    return data; // { version, rol, capitulos: [{ id, titulo, icono, bloques, secciones: [...] }] }
}

// Las imágenes también están protegidas por rol: se piden con la sesión y no por una URL pública.
export async function getImagenManual(archivo) {
    const { data } = await api.get(`/api/manual/imagenes/${archivo}`, { responseType: 'blob' });
    return data;
}

export async function descargarManualPdf() {
    const { data } = await api.get('/api/manual/pdf', { responseType: 'blob' });
    const url = window.URL.createObjectURL(new Blob([data], { type: 'application/pdf' }));
    const enlace = document.createElement('a');
    enlace.href = url;
    enlace.download = 'Manual de usuario MANTIA CM.pdf';
    document.body.appendChild(enlace);
    enlace.click();
    enlace.remove();
    window.setTimeout(() => window.URL.revokeObjectURL(url), 1000);
}
