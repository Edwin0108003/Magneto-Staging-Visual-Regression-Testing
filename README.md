# 🎭 Magneto HR - Visual Regression Testing

Script automatizado de regresión visual para comparar la página de **Jobs (Vacantes)** de **Producción vs Staging** de Magneto HR usando Playwright y pixelmatch.

## 📋 Requisitos

- Node.js 16+ 
- npm o yarn

## 🚀 Instalación

1. **Instalar dependencias:**
```powershell
npm install
```

2. **Instalar navegador Chromium de Playwright:**
```powershell
npm run install-browsers
```

## 🎯 Uso

### Comparación completa de la página

Ejecutar el script de pruebas completo:
```powershell
npm test
```

O directamente:
```powershell
node visual-regression.js
```

### Comparar una card específica (Active badge, etc.)

Para comparar solo **una card individual** entre baseline y staging:

1. **Editar `compare-card.js`** y ajustar:
```javascript
// Línea ~27-28
cardSelector: '[class*="card"]',  // Selector CSS de las cards
cardIndex: 0,  // Índice de la card (0 = primera, 1 = segunda, etc.)
```

2. **Ejecutar:**
```powershell
npm run compare-card
```

Esto capturará solo esa card específica de ambos entornos y mostrará las diferencias.

**Ventajas:**
- ✅ Comparación precisa del badge "Active" y su posición
- ✅ Ignora el resto de la página
- ✅ Detecta diferencias mínimas en texto, alineación, colores
- ✅ Más rápido (no espera toda la página)

## 📸 ¿Qué hace el script?

1. **Inicia sesión automáticamente** en dos entornos:
   - ✅ **Producción**: `https://app.magnetohr.com/company/jobs`
   - 🔧 **Staging**: `https://stagingfront.magnetohr.com/en/company/jobs`

2. **Navega a la página de Jobs** y espera a que cargue completamente

3. **Captura screenshots** en 3 viewports responsivos:
   - 📱 **Móvil**: 375x667px
   - 📱 **Tablet**: 768x1024px
   - 💻 **Desktop**: 1920x1080px (Full HD)

4. **Compara pixel a pixel** producción vs staging usando pixelmatch

5. **Genera reportes visuales**:
   - ✅ Si diferencias < 0.1%: Muestra `OK`
   - ❌ Si diferencias > 0.1%: Genera imagen con diferencias resaltadas en rojo

## 📁 Archivos generados

Todas las capturas se organizan en carpetas dentro de `./visual-comparison/`:

```
visual-comparison/
├── reporte-visual.html          # 📄 REPORTE HTML INTERACTIVO
│
├── baseline/                    # 📊 REFERENCIA (Producción - App)
│   ├── mobile.png              # Screenshot baseline móvil
│   ├── tablet.png              # Screenshot baseline tablet
│   └── desktop.png             # Screenshot baseline desktop
│
├── staging-results/             # 🔧 A VERIFICAR (Staging)
│   ├── mobile.png              # Screenshot staging móvil
│   ├── tablet.png              # Screenshot staging tablet
│   └── desktop.png             # Screenshot staging desktop
│
└── differences/                 # ❌ DIFERENCIAS (Rojo)
    ├── diff-mobile.png         # Diferencias en móvil
    ├── diff-tablet.png         # Diferencias en tablet
    └── diff-desktop.png        # Diferencias en desktop
```

### 📊 Interpretación de resultados

- **Baseline**: Capturas de **Producción (app.magnetohr.com)** - Este es el comportamiento correcto
- **Staging**: Capturas de **Staging (stagingfront.magnetohr.com)** - Este es el entorno a verificar
- **Differences**: Imágenes con las diferencias resaltadas en **rojo**
- **reporte-visual.html**: Reporte HTML interactivo con comparaciones lado a lado

### 🌐 Ver el reporte visual

Después de ejecutar el script, abre el archivo HTML en tu navegador:
```powershell
# Abrir automáticamente en el navegador predeterminado
start visual-comparison/reporte-visual.html
```

El reporte muestra:
- ✅ Estado general de las pruebas
- 📊 Estadísticas de diferencias por viewport
- 🖼️ Comparaciones visuales lado a lado (Baseline | Staging | Diferencias)
- 📈 Métricas detalladas de píxeles diferentes

## 🔧 Configuración

El script usa las credenciales configuradas en `CONFIG`:

```javascript
credentials: {
  email: 'hsantos@team.solucionesroots.com',
  password: 'Prueba123#'
}
```

### Modificar umbral de diferencia

En `visual-regression.js`, línea ~33:
```javascript
diffThreshold: 0.001  // 0.1% de píxeles diferentes aceptable
```

### Ajustar timeouts

Para conexiones lentas, aumentar timeouts (línea ~60):
```javascript
await page.goto(url, { 
  waitUntil: 'networkidle', 
  timeout: 60000  // 60 segundos
});
```

## 📊 Ejemplo de salida

```
🚀 Iniciando prueba de regresión visual Magneto HR - Página de Jobs
=====================================================================
📊 Baseline: Producción (app.magnetohr.com)
🔧 A verificar: Staging (stagingfront.magnetohr.com)
=====================================================================

📁 Carpeta creada: ./visual-comparison/baseline
📁 Carpeta creada: ./visual-comparison/staging-results
📁 Carpeta creada: ./visual-comparison/differences

🌐 Lanzando navegador Chromium...

==================================================
📦 BASELINE: PRODUCCIÓN (App)
==================================================

🔐 Iniciando sesión en Producción...
   🔄 Intento 1 de 3...
   ✓ Email ingresado
   ✓ Contraseña ingresada
   ✓ Botón de login presionado
   ✅ Login exitoso - Acceso a página de Jobs confirmado

💼 Esperando carga completa de la página de Jobs...
   ✓ Carga de red completada (verificación 1/3)
   ⏳ Esperando contenido dinámico (5 segundos)...
   ✅ Página de Jobs de Producción completamente cargada

📸 Capturando screenshots de Baseline (Producción)...
   📱 Capturando viewport mobile (375x667)...
   ✓ Screenshot guardada: ./visual-comparison/baseline/mobile.png
   📱 Capturando viewport tablet (768x1024)...
   ✓ Screenshot guardada: ./visual-comparison/baseline/tablet.png
   💻 Capturando viewport desktop (1280x800)...
   ✓ Screenshot guardada: ./visual-comparison/baseline/desktop.png

==================================================
🔧 STAGING: A Verificar
==================================================
[... proceso similar para staging ...]

==================================================
⚖️  COMPARACIÓN: Baseline (App) vs Staging
==================================================

🔍 Comparando mobile...
   📊 Baseline (App): ./visual-comparison/baseline/mobile.png
   🔧 Staging: ./visual-comparison/staging-results/mobile.png
   ❌ DIFERENCIAS DETECTADAS:
      Píxeles diferentes: 15,234
      Porcentaje: 6.0823%
      Imagen guardada en: ./visual-comparison/differences/diff-mobile.png

==================================================
📋 RESUMEN FINAL - Baseline vs Staging
==================================================
❌ SE DETECTARON DIFERENCIAS ENTRE STAGING Y BASELINE

📊 Detalle por viewport:
   ❌ MOBILE: 15,234 píxeles diferentes (6.0823%)
   ✅ TABLET: 89 píxeles diferentes (0.0113%)
   ✅ DESKTOP: 124 píxeles diferentes (0.0121%)

📁 Estructura de archivos generados:

   ./visual-comparison/baseline/ (Referencia - App/Producción)
   ├── mobile.png
   ├── tablet.png
   └── desktop.png

   ./visual-comparison/staging-results/ (A verificar - Staging)
   ├── mobile.png
   ├── tablet.png
   └── desktop.png

   ./visual-comparison/differences/ (Diferencias resaltadas en rojo)
   ├── diff-mobile.png
   ├── diff-tablet.png
   └── diff-desktop.png

🔒 Cerrando navegador...
✨ Proceso completado
```

## 🛠️ Solución de problemas

### Error de login
- Verificar credenciales en `CONFIG.credentials`
- Revisar si cambió la estructura HTML del formulario de login
- Ver screenshot de error en `./visual-comparison/error-login-*.png`

### Timeout en carga de página
- Aumentar `timeout` en las configuraciones
- Verificar conexión a internet
- Comprobar que el entorno esté disponible

### Diferencias inesperadas
- Contenido dinámico (fechas, notificaciones) puede causar diferencias
- Banners promocionales temporales
- Datos de usuario diferentes entre entornos
- Revisar las imágenes `diff-*.png` para identificar qué cambió

## 📝 Notas técnicas

- **Modo headless**: `false` para ver el proceso en tiempo real
- **slowMo**: 100ms de delay entre acciones para mejor visualización
- **fullPage**: Captura scroll completo de la página
- **networkidle**: Espera a que no haya actividad de red por 500ms
- **pixelmatch threshold**: 0.1 (sensibilidad media para anti-aliasing)
- **Scroll automático**: Hace scroll completo antes de capturar para cargar elementos lazy-load
- **Múltiples verificaciones**: Espera networkidle hasta 3 veces para asegurar carga completa
- **Contenido dinámico**: Las diferencias en cantidad de cards o datos específicos son normales (diferentes bases de datos)
- **Enfoque del análisis**: Se verifica el **responsive layout y estructura visual**, no el contenido específico

### 🎯 Qué se verifica

✅ **Sí se verifica:**
- Posicionamiento de elementos (alineación, márgenes, padding)
- Estructura del layout responsive
- Tamaños y proporciones de componentes
- Estilos CSS aplicados
- Visibilidad de elementos

❌ **No se debe considerar error:**
- Cantidad diferente de cards (diferentes datos)
- Textos específicos diferentes
- Fechas o timestamps
- Notificaciones o badges dinámicos

## 📦 Dependencias

- **playwright**: ^1.40.0 - Automatización de navegador
- **pixelmatch**: ^5.3.0 - Comparación pixel a pixel
- **pngjs**: ^7.0.0 - Manipulación de imágenes PNG

## 🤝 Contribuir

Para modificar el script:
1. Editar `visual-regression.js`
2. Ajustar `CONFIG` para tus necesidades
3. Ejecutar `npm test` para probar cambios

## 📄 Licencia

ISC
