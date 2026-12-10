import { useEffect } from "react";
import { useConfirm } from "../../context/ConfirmContext.jsx";

// Escucha el 409 de "edición simultánea" que detecta api/axios.js (un usuario con más prioridad
// guardó el mismo registro al mismo tiempo) y muestra el aviso personalizado con el botón "Recargar".
export default function EscuchaConflictosEdicion() {
    const pedirConfirmacion = useConfirm();

    useEffect(() => {
        const alRecibir = async (e) => {
            const recargar = await pedirConfirmacion({
                titulo: "No se guardaron tus cambios",
                mensaje: e.detail?.mensaje || "Este registro fue modificado al mismo tiempo por otra persona. Recarga para ver la versión actual.",
                textoConfirmar: "Recargar",
                textoCancelar: "Cerrar",
                tipo: "warning",
            });
            if (recargar) window.location.reload();
        };
        window.addEventListener("edicion:conflicto", alRecibir);
        return () => window.removeEventListener("edicion:conflicto", alRecibir);
    }, [pedirConfirmacion]);

    return null;
}
