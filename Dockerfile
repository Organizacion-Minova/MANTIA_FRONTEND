# MANTIA frontend - imagen de DESARROLLO (LOCAL)
# El código se monta desde docker-compose.yml (MANTIA_BACKEND); Vite recarga solo.
FROM node:22-alpine

WORKDIR /app

# La carpeta node_modules es un volumen de Docker: se crea con permisos del usuario "node"
RUN mkdir -p /app/node_modules && chown -R node:node /app
USER node

EXPOSE 5173

# Instala dependencias si faltan o si cambió package-lock.json, y arranca Vite
CMD ["sh", "-c", "if [ ! -f node_modules/.mantia-lock ] || ! cmp -s package-lock.json node_modules/.mantia-lock; then npm install --no-audit --no-fund && cp package-lock.json node_modules/.mantia-lock; fi && npm run dev -- --host 0.0.0.0 --port 5173"]
