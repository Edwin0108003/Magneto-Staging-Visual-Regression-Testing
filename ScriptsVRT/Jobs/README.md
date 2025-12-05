# 📊 Visual Regression Testing - Jobs

Scripts de pruebas de regresión visual para la sección de Jobs de Magneto HR.

## 📁 Estructura

```
Jobs/
├── ScriptJobsCompleto.js     # 🎯 Script maestro (ejecuta todos los componentes)
├── ScriptJobsVistaGeneral.js # 📋 Solo Vista General
├── ScriptJobsFiltros1.js      # 🔍 Solo Filtros
└── ScriptJobsOpciones.js      # ⋮ Solo Menú Opciones (3 puntos)
```

## 🚀 Comandos Disponibles

### Ejecutar todos los componentes (Recomendado)
```bash
npm test
```
Ejecuta `ScriptJobsCompleto.js` que captura:
- ✅ Vista General
- ✅ Filtros
- ✅ Opciones (Menú 3 puntos)

Genera un **reporte unificado** con tabs para elegir qué componente visualizar.

### Ejecutar componentes individuales

#### Vista General solamente
```bash
npm run test:vista-general
```

#### Filtros solamente
```bash
npm run test:filtros
```

#### Opciones (Menú 3 puntos) solamente
```bash
npm run test:opciones
```

## 📦 Componentes

### 1️⃣ Vista General (`JobsVistaGeneral`)
- **Descripción**: Captura la vista completa de la página de Jobs
- **Acción**: Scroll completo por toda la página
### 2️⃣ Filtros (`JobsFiltros1`)
- **Descripción**: Captura el panel de filtros abierto
- **Acción**: Click en "Search and Filter Posts" para abrir el panel
- **Carpetas**:
  - `MagnetoAppBaseline/JobsBaseline/JobsFiltros1/`
  - `MagnetoStaging/JobsStaging/JobsFiltros1/`
  - `MagnetoDiferencias/JobsDiferencias/JobsFiltros1/`

### 3️⃣ Opciones (`JobsOpciones`)
- **Descripción**: Captura el menú desplegable de opciones
- **Acción**: Click en el botón de 3 puntos (⋮) para abrir el menú
- **Carpetas**:
  - `MagnetoAppBaseline/JobsBaseline/JobsOpciones/`
  - `MagnetoStaging/JobsStaging/JobsOpciones/`
  - `MagnetoDiferencias/JobsDiferencias/JobsOpciones/`
- **Acción**: Click en "Search and Filter Posts" para abrir el panel
- **Carpetas**:
  - `MagnetoAppBaseline/JobsBaseline/JobsFiltros1/`
  - `MagnetoStaging/JobsStaging/JobsFiltros1/`
  - `MagnetoDiferencias/JobsDiferencias/JobsFiltros1/`
## 📄 Reportes

### Reporte Unificado (Recomendado)
**Ruta**: `MagnetoDiferencias/JobsDiferencias/ReporteJobs.html`

Generado por `ScriptJobsCompleto.js`:
- ✅ Tabs para cambiar entre componentes (Vista General | Filtros | Opciones)
- ✅ Dashboard con estadísticas por componente
- ✅ Lightbox con zoom y navegación
- ✅ Diseño Magneto HR

### Reportes Individuales
- `MagnetoDiferencias/JobsDiferencias/ReporteJobsVistaGeneral.html` (si se ejecuta individualmente)
- `MagnetoDiferencias/JobsDiferencias/ReporteJobsFiltros1.html` (si se ejecuta individualmente)
- `MagnetoDiferencias/JobsDiferencias/ReporteJobsOpciones.html` (si se ejecuta individualmente)
- ✅ Tabs para cambiar entre componentes
- ✅ Dashboard con estadísticas por componente
- ✅ Lightbox con zoom y navegación
- ✅ Diseño Magneto HR

### Reportes Individuales
- `MagnetoDiferencias/ReporteJobsVistaGeneral.html` (si se ejecuta individualmente)
- `MagnetoDiferencias/ReporteJobsFiltros1.html` (si se ejecuta individualmente)

## 🎨 Características del Reporte

- **Tabs**: Selector superior para cambiar entre componentes
- **Dashboard**: 4 cards con métricas por componente
- **Comparaciones**: Vista lado a lado (Baseline | Staging | Diferencias)
- **Lightbox**: 
  - Click: Zoom 1x → 1.5x → 2.5x → 1x
  - Rueda: Zoom continuo 1x-3x
  - Arrastre: Pan cuando está en zoom
  - Flechas: ← → para navegar

## ⚙️ Configuración

Cada script tiene su propia configuración en `CONFIG`:

```javascript
const CONFIG = {
  production: { /* URLs de producción */ },
  staging: { /* URLs de staging */ },
  credentials: { /* Credenciales de acceso */ },
  viewports: [ /* Configuración de viewports */ ],
  outputDirs: { /* Rutas de salida */ },
  diffThreshold: 0.01,  // 1% de diferencia máxima
  pixelmatchThreshold: 0.01  // Sensibilidad de comparación
};
```

## 🔧 Agregar Nuevos Componentes

Para agregar un nuevo componente (ej: `JobsFiltros2`):

1. **Crear script individual**:
   ```bash
   # Copiar ScriptJobsFiltros1.js como base
   ScriptJobsFiltros2.js
   ```

2. **Actualizar CONFIG**:
   ```javascript
   outputDirs: {
     baseline: './MagnetoAppBaseline/JobsBaseline/JobsFiltros2',
     staging: './MagnetoStaging/JobsStaging/JobsFiltros2',
     diff: './MagnetoDiferencias/JobsDiferencias/JobsFiltros2'
   }
   ```

3. **Actualizar acción de captura**:
   ```javascript
   async function navigateToJobs(page, jobsUrl) {
     // Tu lógica específica para este componente
   }
   ```

4. **Agregar a ScriptJobsCompleto.js**:
   components: [
     { id: 'vista-general', name: 'Vista General', ... },
     { id: 'filtros-1', name: 'Filtros', ... },
     { id: 'filtros-2', name: 'Filtros 2', ... }  // ← Nuevo
   ]
   ```

5. **Agregar comando a package.json**:
   ```json
   "test:filtros2": "node ScriptsVRT/Jobs/ScriptJobsFiltros2.js"
   ```

## 📊 Estructura de Salida

```
MagnetoAppBaseline/JobsBaseline/
├── JobsVistaGeneral/
│   ├── Movil/
│   │   └── MagnetoAppBaseline_JobsBaseline_JobsVistaGeneral_Movil.png
│   ├── Tablet/
│   │   └── MagnetoAppBaseline_JobsBaseline_JobsVistaGeneral_Tablet.png
│   └── Desktop/
│       └── MagnetoAppBaseline_JobsBaseline_JobsVistaGeneral_Desktop.png
├── JobsFiltros1/
│   ├── Movil/
│   ├── Tablet/
│   └── Desktop/
└── JobsOpciones/
    ├── Movil/
    ├── Tablet/
    └── Desktop/

MagnetoStaging/JobsStaging/
├── JobsVistaGeneral/
├── JobsFiltros1/
└── JobsOpciones/

MagnetoDiferencias/JobsDiferencias/
├── JobsVistaGeneral/
├── JobsFiltros1/
1. **Ejecutar pruebas**: `npm test`
2. **Revisar consola**: Ver progreso y resultados
3. **Abrir reporte**: `MagnetoDiferencias/JobsDiferencias/ReporteJobs.html`
4. **Cambiar tabs**: Seleccionar componente a revisar (Vista General | Filtros | Opciones)
5. **Analizar diferencias**: Click en imágenes para zoom
6. **Validar cambios**: ✅ Aceptable o ⚠️ Requiere revisión

1. **Ejecutar pruebas**: `npm test`
2. **Revisar consola**: Ver progreso y resultados
3. **Abrir reporte**: `MagnetoDiferencias/ReporteJobs.html`
4. **Cambiar tabs**: Seleccionar componente a revisar
5. **Analizar diferencias**: Click en imágenes para zoom
6. **Validar cambios**: ✅ Aceptable o ⚠️ Requiere revisión

## 📝 Notas

- Las imágenes se sobrescriben en cada ejecución
- Threshold de 1% (0.01) es muy estricto
- Headless mode activado por defecto para velocidad
- Login con 3 reintentos automáticos
- Scroll completo antes de capturar para cargar lazy loading

---

**MAGNETOHR © 2025** - Visual Regression Testing
