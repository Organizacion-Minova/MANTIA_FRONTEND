import { useCallback, useEffect, useRef, useState } from "react";
import { obtenerRecordatorios, cancelarRecordatorio } from "../api/recordatorios";
import { useConfirm } from "../context/ConfirmContext.jsx";

// Tiempo que falta en hh:mm:ss (las horas pueden pasar de 24: un recordatorio puede ser a 30 días)
export function formatearRestante(segundos) {
    const total = Math.max(0, Math.floor(segundos));
    const h = Math.floor(total / 3600);
    const m = Math.floor((total % 3600) / 60);
    const s = total % 60;
    return [h, m, s].map((n) => String(n).padStart(2, "0")).join(":");
}

/**
 * Lista "Programados" con temporizador en vivo (campana y página Alertas).
 * - Cada segundo recalcula lo que falta para cada recordatorio.
 * - Cuando uno llega a cero vuelve a pedir la lista: el servidor lo envía como alerta normal
 *   y se avisa a la campana para que la muestre.
 */
export function useRecordatorios() {
    const [recordatorios, setRecordatorios] = useState([]);
    const [ahora, setAhora] = useState(() => Date.now());
    const [desfase, setDesfase] = useState(0); // diferencia entre el reloj del servidor y el del navegador
    const cargandoRef = useRef(false);
    const pedirConfirmacion = useConfirm();

    const cargar = useCallback(async () => {
        if (cargandoRef.current) return;
        cargandoRef.current = true;
        try {
            const datos = await obtenerRecordatorios();
            if (datos?.ahora) setDesfase(new Date(datos.ahora).getTime() - Date.now());
            setRecordatorios(Array.isArray(datos?.recordatorios) ? datos.recordatorios : []);
            // Se enviaron recordatorios que llegaron a cero: la campana los muestra ya
            if (datos?.enviados > 0) window.dispatchEvent(new Event("notificaciones:actualizar"));
        } catch (error) {
            console.error("No se pudieron cargar los recordatorios", error);
        } finally {
            cargandoRef.current = false;
        }
    }, []);

    useEffect(() => {
        cargar();
        const cargarSiSeVe = () => { if (document.visibilityState === "visible") cargar(); };
        const intervalo = window.setInterval(cargarSiSeVe, 60000);
        window.addEventListener("recordatorios:actualizar", cargar);
        document.addEventListener("visibilitychange", cargarSiSeVe);
        return () => {
            window.clearInterval(intervalo);
            window.removeEventListener("recordatorios:actualizar", cargar);
            document.removeEventListener("visibilitychange", cargarSiSeVe);
        };
    }, [cargar]);

    // Reloj de un segundo, solo mientras haya recordatorios pendientes
    useEffect(() => {
        if (recordatorios.length === 0) return undefined;
        const reloj = window.setInterval(() => setAhora(Date.now()), 1000);
        return () => window.clearInterval(reloj);
    }, [recordatorios.length]);

    const conRestante = recordatorios.map((r) => ({
        ...r,
        restante: Math.max(0, (new Date(r.programado_para).getTime() - (ahora + desfase)) / 1000),
    }));

    // Alguno llegó a cero: se pide la lista otra vez (el servidor lo convierte en alerta)
    const hayEnCero = conRestante.some((r) => r.restante <= 0);
    useEffect(() => {
        if (!hayEnCero) return undefined;
        const espera = window.setTimeout(cargar, 1500);
        return () => window.clearTimeout(espera);
    }, [hayEnCero, cargar]);

    const cancelar = useCallback(async (recordatorio) => {
        const confirmado = await pedirConfirmacion({
            titulo: "Cancelar recordatorio",
            mensaje: `¿Quieres cancelar el recordatorio "${recordatorio.titulo}"?`,
            textoConfirmar: "Cancelar recordatorio",
            textoCancelar: "Volver",
            tipo: "warning",
        });
        if (!confirmado) return;
        try {
            await cancelarRecordatorio(recordatorio.id); // el aviso de éxito o error lo muestra axios
            setRecordatorios((prev) => prev.filter((r) => r.id !== recordatorio.id));
        } catch {
            cargar();
        }
    }, [pedirConfirmacion, cargar]);

    return { recordatorios: conRestante, cancelar, recargar: cargar };
}
