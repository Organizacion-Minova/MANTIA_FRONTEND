// Reconocimiento de voz del navegador (Chrome y Edge). Lo usa el micrófono del chat de MANTIA IA
// (components/IAMantia/BotonDictar.jsx).
export const Reconocimiento = typeof window !== "undefined"
    ? window.SpeechRecognition || window.webkitSpeechRecognition
    : null;
