# RastreaPisos — Referencia de base de datos fija

Este archivo guarda las referencias públicas (sin secretos ni claves privadas) de la base de datos fija de Cloud Firestore para poder recuperarla fácilmente al sincronizar con GitHub o abrir una sesión nueva.

## Coordenadas actuales

- **Firebase Project ID:** `platinum-region-466017-c0`
- **Firestore Database ID:** `ai-studio-rastreapisos2-2afbe8ea-d3b0-4f32-a217-da90433a3239`
- **Bases de datos anteriores (solo referencia histórica):**
  - `gen-lang-client-0508062650` / `ai-studio-rastreapisos2-2598681d-195d-4910-93d7-e445962d8a6f`
  - `compact-flash-481518-u3` / `ai-studio-rastreapisos2-c9c3ec75-beb8-4256-93c4-d6c47a143b51`
  - `gen-lang-client-0574102799` / `ai-studio-rastreapisos2-cd6e1c9a-e324-44c5-86ff-6d1d2d0ab658`
  - `mystic-setting-x3zd3` / `ai-studio-4371719c-be5d-422a-8920-175dcb0db433`
  - `refined-port-c3zd3` / `ai-studio-2ccf93d0-be92-4fb4-a9e6-f6968ea2743b`
- **Archivos de sincronización clave:**
  - `firebase-applet-config.json` (configuración cliente del proyecto actual)
  - `firestore.rules` (reglas de seguridad desplegadas)
  - `firebase-blueprint.json` (esquema de colecciones y campos)

## Checklist al guardar en GitHub

1. Subir el código actualizado junto con `firestore.rules`, `firebase-blueprint.json`, `firebase-applet-config.json` y este archivo `BASE_DE_DATOS_FIJA.md`.
2. Verificar que `firebase-applet-config.json` sigue apuntando a `platinum-region-466017-c0` y `ai-studio-rastreapisos2-2afbe8ea-d3b0-4f32-a217-da90433a3239`.
3. Al abrir un proyecto nuevo y pegar la URL de GitHub, comprobar primero si es posible reutilizar esta base de datos (`platinum-region-466017-c0`) antes de crear una nueva.
4. Tras desplegar cambios en filtros o verificaciones, validar las reglas (`npx eslint firestore.rules`) y desplegarlas en Firestore.
5. Hacer una prueba rápida de guardado (datos, imágenes, filtros, observaciones y facturas/créditos) y recargar para confirmar la persistencia.
