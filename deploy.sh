#!/bin/bash

set -e

KEY_PATH=~/Downloads/life2food.pem
USER=ec2-user
HOST=3.149.164.235
REMOTE_DIR=/mnt/data/floodalert/browser
DOMAIN=floodalert.alxbryann.cloud

echo "🚀 Iniciando despliegue de $DOMAIN..."

# 1. Build de producción
echo "📦 Compilando proyecto Angular..."
npm run build -- --configuration production

# 2. Subir archivos al servidor
echo "📤 Subiendo archivos a $HOST:$REMOTE_DIR..."
ssh -i "$KEY_PATH" "$USER@$HOST" "sudo mkdir -p $REMOTE_DIR && sudo chown $USER:$USER $REMOTE_DIR"
scp -i "$KEY_PATH" -r dist/flood-alert-bogota/browser/* "$USER@$HOST:$REMOTE_DIR/"

# 3. Recargar nginx
echo "🔄 Recargando nginx..."
ssh -i "$KEY_PATH" "$USER@$HOST" "sudo nginx -s reload"

echo "✅ Despliegue completado: https://$DOMAIN"
