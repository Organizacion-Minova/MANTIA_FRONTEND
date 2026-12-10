import api from './axios';

// Recordatorios que programa MANTIA IA ("recuérdame medir gases a las 3 pm")
// Devuelve { recordatorios, enviados, ahora }. Al pedirla, el servidor envía los que ya llegaron a su hora.
export async function obtenerRecordatorios() {
    const { data } = await api.get('/api/recordatorios');
    return data;
}

export async function cancelarRecordatorio(id) {
    const { data } = await api.delete(`/api/recordatorios/${id}`);
    return data;
}
