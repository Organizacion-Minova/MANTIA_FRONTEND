// Calcula la prueba de trabajo sin congelar la página.
import { buscarNonce } from "./pruebaTrabajo";

self.onmessage = ({ data: { semilla, dificultad } }) => {
    const bloque = 50000;
    for (let desde = 0; desde < 4e9; desde += bloque) {
        const nonce = buscarNonce(semilla, dificultad, desde, bloque);
        if (nonce !== null) {
            self.postMessage({ nonce });
            return;
        }
    }
    self.postMessage({ nonce: null });
};
