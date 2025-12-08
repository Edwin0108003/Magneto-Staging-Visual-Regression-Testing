import { chromium } from 'playwright';
import pixelmatch from 'pixelmatch';
import { PNG } from 'pngjs';
import fs from 'fs';
import path from 'path';

// Configuración principal
const CONFIG = {
  production: {
    name: 'Producción',
    url: 'https://app.magnetohr.com/auth/company?sign-in=true',
    jobsUrl: 'https://app.magnetohr.com/company/jobs'
  },
  staging: {
    name: 'Staging',
    url: 'https://stagingfront.magnetohr.com/en/auth/company?sign-in=true',
    jobsUrl: 'https://stagingfront.magnetohr.com/en/company/jobs'
  },
  credentials: {
    email: 'sejapop747@arqsis.com',
    password: 'Prueba123#'
  },
  viewports: [
    { name: 'Movil', width: 375, height: 1200 },
    { name: 'Tablet', width: 768, height: 1024 },
    { name: 'Desktop', width: 1920, height: 1080 }
  ],
  outputDirs: {
    baseline: './MagnetoAppBaseline/JobsBaseline/JobsDetails',
    staging: './MagnetoStaging/JobsStaging/JobsDetails',
    diff: './MagnetoDiferencias/JobsDiferencias/JobsDetails'
  },
  diffThreshold: 0.01,
  pixelmatchThreshold: 0.01
};

/**
 * Login con reintentos
 */
async function login(page, url, jobsUrl, envName, maxRetries = 3) {
  console.log(`\n🔐 Iniciando sesión en ${envName}...`);
  
  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      console.log(`   🔄 Intento ${attempt} de ${maxRetries}...`);
      
      await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 30000 });
      await page.waitForTimeout(1000);

      await page.fill('input[name="email"]', CONFIG.credentials.email);
      await page.waitForTimeout(300);
      
      await page.fill('input[type="password"]', CONFIG.credentials.password);
      await page.waitForTimeout(500);
      
      // Click en submit
      await page.click('button[type="submit"]');
      console.log(`   ✓ Credenciales enviadas`);
      
      await page.waitForTimeout(2000);
      
      try {
        await page.goto(jobsUrl, { waitUntil: 'domcontentloaded', timeout: 30000 });
      } catch (e) {
        console.log(`   ⚠️  ${e.message}`);
      }
      
      await page.waitForTimeout(2000);
      await page.waitForLoadState('networkidle', { timeout: 10000 }).catch(() => {});
      
      const currentUrl = page.url();
      console.log(`   📍 URL actual: ${currentUrl}`);
      
      if (currentUrl.includes('/company/jobs') || currentUrl.includes('/jobs')) {
        console.log(`   ✅ Login exitoso en ${envName}`);
        return true;
      }
      
      if (attempt < maxRetries) {
        console.log(`   ⚠️  Login no confirmado, reintentando...`);
        await page.waitForTimeout(2000);
      }
      
    } catch (error) {
      console.error(`   ❌ Error en intento ${attempt}:`, error.message);
      if (attempt === maxRetries) {
        throw new Error(`Login falló después de ${maxRetries} intentos en ${envName}`);
      }
      await page.waitForTimeout(2000);
    }
  }
  
  return false;
}

/**
 * Navega a Jobs y hace click en el elemento de detalles
 */
async function navigateToJobs(page, jobsUrl, envName) {
  console.log(`\n📄 Preparando página de Jobs - Detalles...`);
  
  for (let i = 0; i < 2; i++) {
    await page.waitForLoadState('networkidle', { timeout: 5000 }).catch(() => {});
    await page.waitForTimeout(1000);
  }
  
  await page.waitForTimeout(3000);
  
  // Scroll para asegurar que el elemento esté visible
  await page.evaluate(async () => {
    await new Promise((resolve) => {
      let totalHeight = 0;
      const distance = 300;
      const timer = setInterval(() => {
        window.scrollBy(0, distance);
        totalHeight += distance;
        if (totalHeight >= document.body.scrollHeight) {
          clearInterval(timer);
          window.scrollTo(0, 0);
          setTimeout(resolve, 100);
        }
      }, 100);
    });
  });
  
  await page.waitForTimeout(2000);
  
  // Buscar y hacer click en el elemento de detalles
  console.log(`   🔗 Buscando elemento de detalles del job...`);
  try {
    // Determinar el selector según el ambiente
    let detailsSelector;
    let targetUrl;
    
    if (envName === 'Producción') {
      // Para producción: buscar elemento con href que contenga /jobs/details/8550
      detailsSelector = 'a.absolute.inset-0.z-10.cursor-pointer[href*="/jobs/details/8550"]';
      targetUrl = 'https://app.magnetohr.com/company/jobs/details/8550';
    } else {
      // Para staging: buscar elemento con href que contenga /jobs/details/8521
      detailsSelector = 'a.absolute.inset-0.z-10.cursor-pointer[href*="/jobs/details/8521"]';
      targetUrl = 'https://stagingfront.magnetohr.com/en/company/jobs/details/8521';
    }
    
    // Esperar a que el elemento esté disponible
    console.log(`   👀 Esperando elemento con selector: ${detailsSelector}`);
    await page.waitForSelector(detailsSelector, { 
      timeout: 15000,
      state: 'visible' 
    }).catch(async () => {
      console.log(`   ⚠️  Selector principal no encontrado, intentando selector alternativo...`);
      // Intentar selector alternativo sin las clases específicas
      const altSelector = envName === 'Producción' 
        ? 'a[href*="/jobs/details/8550"]' 
        : 'a[href*="/jobs/details/8521"]';
      
      await page.waitForSelector(altSelector, { 
        timeout: 15000,
        state: 'visible' 
      });
      detailsSelector = altSelector;
    });
    
    console.log(`   ✓ Elemento encontrado, haciendo click...`);
    
    // Hacer click en el elemento
    await page.click(detailsSelector, { timeout: 5000 }).catch(async () => {
      console.log(`   ⚠️  Click falló, intentando con selector alternativo...`);
      // Si falla, intentar con el selector alternativo
      const altSelector = envName === 'Producción' 
        ? 'a[href*="/jobs/details/8550"]' 
        : 'a[href*="/jobs/details/8521"]';
      await page.click(altSelector, { timeout: 5000 });
    });
    
    console.log(`   ✓ Click en elemento de detalles exitoso`);
    
    // Esperar a que navegue a la página de detalles
    await page.waitForTimeout(3000);
    await page.waitForLoadState('networkidle', { timeout: 15000 }).catch(() => {});
    
    // Verificar que estamos en la página de detalles correcta
    const currentUrl = page.url();
    console.log(`   📍 URL actual: ${currentUrl}`);
    
    if (!currentUrl.includes('/jobs/details/')) {
      console.log(`   ⚠️  No se detectó navegación a página de detalles, intentando navegación directa...`);
      await page.goto(targetUrl, { waitUntil: 'domcontentloaded', timeout: 30000 });
      await page.waitForTimeout(2000);
      await page.waitForLoadState('networkidle', { timeout: 15000 }).catch(() => {});
    } else {
      // Verificar que estamos en la URL correcta
      const expectedId = envName === 'Producción' ? '8550' : '8521';
      if (!currentUrl.includes(`/jobs/details/${expectedId}`)) {
        console.log(`   ⚠️  URL no coincide con la esperada, navegando directamente...`);
        await page.goto(targetUrl, { waitUntil: 'domcontentloaded', timeout: 30000 });
        await page.waitForTimeout(2000);
        await page.waitForLoadState('networkidle', { timeout: 15000 }).catch(() => {});
      }
    }
    
  } catch (error) {
    console.log(`   ⚠️  Error al hacer click en elemento: ${error.message}`);
    console.log(`   🔄 Intentando navegación directa a página de detalles...`);
    
    // Si falla el click, intentar navegar directamente
    try {
      const targetUrl = envName === 'Producción' 
        ? 'https://app.magnetohr.com/company/jobs/details/8550'
        : 'https://stagingfront.magnetohr.com/en/company/jobs/details/8521';
      
      await page.goto(targetUrl, { waitUntil: 'domcontentloaded', timeout: 30000 });
      await page.waitForTimeout(2000);
      await page.waitForLoadState('networkidle', { timeout: 15000 }).catch(() => {});
      console.log(`   ✓ Navegación directa exitosa a: ${targetUrl}`);
    } catch (navError) {
      console.log(`   ❌ Error en navegación directa: ${navError.message}`);
      throw navError;
    }
  }
  
  // Scroll completo en la página de detalles para cargar contenido lazy
  await page.waitForTimeout(2000);
  await page.evaluate(async () => {
    await new Promise((resolve) => {
      let totalHeight = 0;
      const distance = 300;
      const timer = setInterval(() => {
        window.scrollBy(0, distance);
        totalHeight += distance;
        if (totalHeight >= document.body.scrollHeight) {
          clearInterval(timer);
          window.scrollTo(0, 0);
          setTimeout(resolve, 100);
        }
      }, 100);
    });
  });
  
  // Forzar opacidad y quitar animaciones
  await page.evaluate(() => {
    document.querySelectorAll('*').forEach(el => {
      const opacity = window.getComputedStyle(el).opacity;
      if (opacity !== '0' && parseFloat(opacity) < 1) {
        el.style.setProperty('opacity', '1', 'important');
      }
      el.style.setProperty('animation', 'none', 'important');
      el.style.setProperty('transition', 'none', 'important');
      el.style.setProperty('filter', 'none', 'important');
    });
  });
  
  await page.waitForTimeout(1000);
  console.log(`   ✅ Página de detalles preparada`);
}

/**
 * Captura screenshots en todos los viewports con nombres descriptivos
 */
async function captureScreenshots(page, environment) {
  const screenshots = [];
  const outputDir = environment === 'baseline' ? CONFIG.outputDirs.baseline : CONFIG.outputDirs.staging;
  
  // Crear directorios por viewport
  for (const viewport of CONFIG.viewports) {
    const viewportDir = path.join(outputDir, viewport.name);
    if (!fs.existsSync(viewportDir)) {
      fs.mkdirSync(viewportDir, { recursive: true });
    }
  }

  for (const viewport of CONFIG.viewports) {
    console.log(`\n   📱 Capturando ${viewport.name} (${viewport.width}x${viewport.height})...`);
    
    await page.setViewportSize({ width: viewport.width, height: viewport.height });
    await page.waitForTimeout(1000);
    
    await page.evaluate(async () => {
      const scrollStep = 300;
      const scrollDelay = 100;
      const maxScroll = document.documentElement.scrollHeight;
      
      for (let i = 0; i < maxScroll; i += scrollStep) {
        window.scrollTo(0, i);
        await new Promise(resolve => setTimeout(resolve, scrollDelay));
      }
      
      window.scrollTo(0, 0);
      await new Promise(resolve => setTimeout(resolve, 500));
    });
    
    // Forzar visibilidad completa
    await page.evaluate(() => {
      document.querySelectorAll('*').forEach(el => {
        const style = window.getComputedStyle(el);
        if (style.opacity !== '0' && parseFloat(style.opacity) < 1) {
          el.style.setProperty('opacity', '1', 'important');
        }
        el.style.setProperty('animation', 'none', 'important');
        el.style.setProperty('transition', 'none', 'important');
        el.style.setProperty('filter', 'none', 'important');
        
        if (el.classList.contains('loading') || el.classList.contains('skeleton')) {
          el.style.setProperty('display', 'none', 'important');
        }
      });
    });
    
    await page.waitForTimeout(1000);
    
    // Nombre descriptivo con ruta completa
    const envPrefix = environment === 'baseline' ? 'MagnetoAppBaseline' : 'MagnetoStaging';
    const filename = `${envPrefix}_JobsBaseline_JobsDetails_${viewport.name}.png`;
    const viewportDir = path.join(outputDir, viewport.name);
    const filepath = path.join(viewportDir, filename);
    
    await page.screenshot({ path: filepath, fullPage: true });
    
    screenshots.push({
      viewport: viewport.name,
      path: filepath
    });
    
    console.log(`      ✓ Guardado: ${filepath}`);
  }
  
  return screenshots;
}

/**
 * Compara dos imágenes y genera el diff con nombres descriptivos
 */
function compareImages(baselinePath, stagingPath, viewport) {
  console.log(`\n   🔍 Comparando: ${viewport}...`);
  
  // Crear directorio de diferencias con estructura de viewport
  const diffDir = path.join(CONFIG.outputDirs.diff, viewport);
  if (!fs.existsSync(diffDir)) {
    fs.mkdirSync(diffDir, { recursive: true });
  }
  
  // Nombre descriptivo para el diff
  const diffFilename = `MagnetoDiferencias_JobsDiferencias_JobsDetails_${viewport}.png`;
  const diffPath = path.join(diffDir, diffFilename);
  
  const img1 = PNG.sync.read(fs.readFileSync(baselinePath));
  const img2 = PNG.sync.read(fs.readFileSync(stagingPath));

  const { width, height } = img1;
  const diff = new PNG({ width, height });

  const numDiffPixels = pixelmatch(
    img1.data,
    img2.data,
    diff.data,
    width,
    height,
    { 
      threshold: CONFIG.pixelmatchThreshold,
      includeAA: false,
      diffColor: [255, 0, 0],
      alpha: 0.8
    }
  );

  fs.writeFileSync(diffPath, PNG.sync.write(diff));

  const totalPixels = width * height;
  const diffPercentage = (numDiffPixels / totalPixels) * 100;
  const isAcceptable = diffPercentage <= (CONFIG.diffThreshold * 100);

  console.log(`      Píxeles diferentes: ${numDiffPixels.toLocaleString()} de ${totalPixels.toLocaleString()}`);
  console.log(`      Diferencia: ${diffPercentage.toFixed(2)}%`);
  console.log(`      Estado: ${isAcceptable ? '✅ ACEPTABLE' : '❌ REQUIERE REVISIÓN'}`);

  return {
    diffPixels: numDiffPixels,
    totalPixels,
    diffPercentage,
    isAcceptable,
    diffPath
  };
}

/**
 * Genera reporte HTML
 */
function generateHTMLReport(comparisons) {
  console.log('\n📊 Generando reporte HTML...');
  
  const reportDir = './MagnetoDiferencias/JobsDiferencias';
  if (!fs.existsSync(reportDir)) {
    fs.mkdirSync(reportDir, { recursive: true });
  }
  
  const reportPath = path.join(reportDir, 'ReporteJobsDetails.html');
  
  const html = `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Reporte Visual Regression - Magneto HR Jobs Details</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      background: #f4f6f9;
      padding: 2rem;
    }
    .container { max-width: 1600px; margin: 0 auto; }
    h1 {
      color: #1e3a5f;
      text-align: center;
      margin-bottom: 2rem;
      font-size: 2rem;
      font-weight: 600;
    }
    .summary {
      margin-bottom: 2rem;
    }
    .summary h2 { 
      color: #1e3a5f; 
      margin-bottom: 1.5rem;
      font-size: 1.3rem;
      font-weight: 600;
    }
    .stats {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
      gap: 1.25rem;
    }
    .stat-card {
      background: white;
      padding: 1.75rem;
      border-radius: 12px;
      border: 1px solid #e5e9f0;
      box-shadow: 0 1px 3px rgba(0,0,0,0.05);
      transition: all 0.3s;
      display: flex;
      align-items: center;
      gap: 1.25rem;
    }
    .stat-card:hover {
      box-shadow: 0 4px 12px rgba(30, 58, 95, 0.12);
      transform: translateY(-2px);
      border-color: #1e3a5f;
    }
    .stat-icon {
      width: 56px;
      height: 56px;
      border-radius: 50%;
      background: #f0f4ff;
      display: flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
    }
    .stat-icon svg {
      width: 28px;
      height: 28px;
      stroke: #1e3a5f;
      stroke-width: 2;
      fill: none;
    }
    .stat-content {
      flex: 1;
      text-align: left;
    }
    .stat-value { 
      font-size: 2rem; 
      font-weight: 700; 
      color: #1e3a5f;
      margin-bottom: 0.25rem;
      line-height: 1;
    }
    .stat-label { 
      color: #64748b; 
      font-size: 0.875rem;
      font-weight: 500;
      line-height: 1.4;
    }
    .comparison-section {
      background: white;
      border-radius: 8px;
      padding: 2rem;
      margin-bottom: 2rem;
      box-shadow: 0 2px 8px rgba(0,0,0,0.08);
      border: 1px solid #e5e9f0;
    }
    .viewport-title {
      font-size: 1.5rem;
      color: #1e3a5f;
      margin-bottom: 1.5rem;
      padding-bottom: 1rem;
      border-bottom: 2px solid #e5e9f0;
      font-weight: 600;
      display: flex;
      align-items: center;
      justify-content: space-between;
    }
    .status-badge {
      display: inline-flex;
      align-items: center;
      gap: 0.5rem;
      padding: 0.5rem 1rem;
      border-radius: 6px;
      font-size: 0.875rem;
      font-weight: 600;
    }
    .badge-success { 
      background: #d1fae5; 
      color: #065f46;
    }
    .badge-warning { 
      background: #fed7aa; 
      color: #92400e;
    }
    .images-grid {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 1.5rem;
      margin-top: 1.5rem;
    }
    .image-container { text-align: center; }
    .image-label {
      font-weight: 600;
      color: #1e3a5f;
      margin-bottom: 0.75rem;
      font-size: 1rem;
    }
    .image-wrapper {
      border: 2px solid #e5e9f0;
      border-radius: 8px;
      overflow: hidden;
      background: #f8fafc;
      transition: all 0.2s;
      cursor: pointer;
      position: relative;
    }
    .image-wrapper img {
      width: 100%;
      height: auto;
      display: block;
    }
    .comparison-section:first-of-type .image-wrapper {
      max-height: 400px;
    }
    .comparison-section:first-of-type .image-wrapper img {
      object-fit: cover;
      object-position: top;
      height: 400px;
    }
    .image-wrapper:hover {
      border-color: #1e3a5f;
      box-shadow: 0 4px 12px rgba(30, 58, 95, 0.15);
    }
    img {
      width: 100%;
      height: auto;
      display: block;
    }
    .footer {
      text-align: center;
      color: #64748b;
      margin-top: 3rem;
      padding: 1.5rem;
      font-size: 0.9rem;
    }
    .lightbox {
      display: none;
      position: fixed;
      top: 0;
      left: 0;
      width: 100%;
      height: 100%;
      background: rgba(15, 23, 42, 0.95);
      z-index: 9999;
      align-items: center;
      justify-content: center;
    }
    .lightbox.active {
      display: flex;
    }
    .lightbox-content {
      position: relative;
      width: 95vw;
      height: 95vh;
      overflow: hidden;
      display: flex;
      align-items: center;
      justify-content: center;
    }
    .lightbox-wrapper {
      flex-shrink: 0;
      transition: transform 0.1s ease-out;
    }
    .lightbox-image {
      display: block;
      cursor: zoom-in;
      user-select: none;
    }
    .lightbox-image.zoomed {
      cursor: grab;
    }
    .lightbox-image.zoomed:active {
      cursor: grabbing;
    }
    .lightbox-image.zoom-max {
      cursor: zoom-out;
    }
    .lightbox-close {
      position: absolute;
      top: 20px;
      right: 20px;
      background: white;
      border: none;
      width: 45px;
      height: 45px;
      border-radius: 8px;
      font-size: 24px;
      cursor: pointer;
      z-index: 10000;
      box-shadow: 0 4px 12px rgba(0,0,0,0.3);
      transition: all 0.2s;
      color: #1e3a5f;
      font-weight: 600;
    }
    .lightbox-close:hover {
      background: #1e3a5f;
      color: white;
    }
    .lightbox-nav {
      position: absolute;
      background: white;
      border: none;
      width: 45px;
      height: 45px;
      border-radius: 8px;
      font-size: 28px;
      cursor: pointer;
      box-shadow: 0 4px 12px rgba(0,0,0,0.3);
      transition: all 0.2s;
      z-index: 10000;
      color: #1e3a5f;
      font-weight: 600;
      display: flex;
      align-items: center;
      justify-content: center;
    }
    .lightbox-nav:hover {
      background: #1e3a5f;
      color: white;
    }
    .lightbox-prev {
      left: 20px;
    }
    .lightbox-next {
      right: 20px;
    }
    .lightbox-counter {
      position: absolute;
      bottom: 20px;
      left: 50%;
      transform: translateX(-50%);
      background: white;
      padding: 0.6rem 1.5rem;
      border-radius: 8px;
      font-weight: 600;
      color: #1e3a5f;
      z-index: 10000;
      box-shadow: 0 4px 12px rgba(0,0,0,0.3);
    }
    .lightbox-title {
      position: absolute;
      top: 20px;
      left: 50%;
      transform: translateX(-50%);
      background: white;
      padding: 0.6rem 1.5rem;
      border-radius: 8px;
      font-weight: 600;
      color: #1e3a5f;
      z-index: 10000;
      box-shadow: 0 4px 12px rgba(0,0,0,0.3);
    }
    .info-text {
      color: #64748b;
      margin-bottom: 1rem;
      font-size: 0.95rem;
    }
  </style>
</head>
<body>
  <div class="container">
    <h1>📊 Visual Regression Testing - Magneto HR Jobs Details</h1>
    
    <div class="summary">
      <h2>Dashboard</h2>
      <div class="stats">
        <div class="stat-card">
          <div class="stat-icon">
            <svg viewBox="0 0 24 24">
              <rect x="3" y="3" width="7" height="7" rx="1"/>
              <rect x="14" y="3" width="7" height="7" rx="1"/>
              <rect x="14" y="14" width="7" height="7" rx="1"/>
              <rect x="3" y="14" width="7" height="7" rx="1"/>
            </svg>
          </div>
          <div class="stat-content">
            <div class="stat-value">${comparisons.length}</div>
            <div class="stat-label">Viewports<br>Comparados</div>
          </div>
        </div>
        <div class="stat-card">
          <div class="stat-icon">
            <svg viewBox="0 0 24 24">
              <polyline points="20 6 9 17 4 12"/>
            </svg>
          </div>
          <div class="stat-content">
            <div class="stat-value">${comparisons.filter(c => c.isAcceptable).length}</div>
            <div class="stat-label">Tests<br>Aceptables</div>
          </div>
        </div>
        <div class="stat-card">
          <div class="stat-icon">
            <svg viewBox="0 0 24 24">
              <circle cx="12" cy="12" r="10"/>
              <line x1="12" y1="8" x2="12" y2="12"/>
              <line x1="12" y1="16" x2="12.01" y2="16"/>
            </svg>
          </div>
          <div class="stat-content">
            <div class="stat-value">${comparisons.filter(c => !c.isAcceptable).length}</div>
            <div class="stat-label">Tests que Requieren<br>Revisión</div>
          </div>
        </div>
        <div class="stat-card">
          <div class="stat-icon">
            <svg viewBox="0 0 24 24">
              <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/>
              <polyline points="7.5 4.21 12 6.81 16.5 4.21"/>
              <polyline points="7.5 19.79 7.5 14.6 3 12"/>
              <polyline points="21 12 16.5 14.6 16.5 19.79"/>
              <polyline points="3.27 6.96 12 12.01 20.73 6.96"/>
              <line x1="12" y1="22.08" x2="12" y2="12"/>
            </svg>
          </div>
          <div class="stat-content">
            <div class="stat-value">${comparisons.reduce((acc, c) => acc + c.diffPixels, 0).toLocaleString()}</div>
            <div class="stat-label">Píxeles con<br>Diferencias</div>
          </div>
        </div>
      </div>
    </div>
    
    ${comparisons.map((comp, compIndex) => `
      <div class="comparison-section">
        <div class="viewport-title">
          <span>${comp.viewport}</span>
          <span class="status-badge ${comp.isAcceptable ? 'badge-success' : 'badge-warning'}">
            ${comp.isAcceptable ? '✓ ACEPTABLE' : '⚠ REVISAR'}
          </span>
        </div>
        <p class="info-text">
          <strong>Diferencia:</strong> ${comp.diffPercentage.toFixed(2)}% 
          (${comp.diffPixels.toLocaleString()} de ${comp.totalPixels.toLocaleString()} píxeles)
        </p>
        <div class="images-grid">
          <div class="image-container">
            <div class="image-label">Producción (Baseline)</div>
            <div class="image-wrapper" onclick="openLightbox(${compIndex}, 0)">
              <img src="${path.relative(reportDir, comp.baseline)}" alt="Baseline ${comp.viewport}">
            </div>
          </div>
          <div class="image-container">
            <div class="image-label">Staging</div>
            <div class="image-wrapper" onclick="openLightbox(${compIndex}, 1)">
              <img src="${path.relative(reportDir, comp.staging)}" alt="Staging ${comp.viewport}">
            </div>
          </div>
          <div class="image-container">
            <div class="image-label">Diferencias</div>
            <div class="image-wrapper" onclick="openLightbox(${compIndex}, 2)">
              <img src="${path.relative(reportDir, comp.diffPath)}" alt="Diff ${comp.viewport}">
            </div>
          </div>
        </div>
      </div>
    `).join('')}
    
    <div class="footer">
      <p>Generado: ${new Date().toLocaleString('es-ES')}</p>
      <p>MAGNETOHR © 2025 - Visual Regression Testing - Jobs Details</p>
    </div>
  </div>

  <div class="lightbox" id="lightbox" onclick="closeLightbox(event)">
    <button class="lightbox-close" onclick="closeLightbox(event)">✕</button>
    <button class="lightbox-nav lightbox-prev" onclick="navigateLightbox(event, -1)">‹</button>
    <button class="lightbox-nav lightbox-next" onclick="navigateLightbox(event, 1)">›</button>
    <div class="lightbox-title" id="lightboxTitle"></div>
    <div class="lightbox-counter" id="lightboxCounter"></div>
    <div class="lightbox-content">
      <div class="lightbox-wrapper">
        <img class="lightbox-image" id="lightboxImage" src="" alt="">
      </div>
    </div>
  </div>

  <script>
    const imageGroups = ${JSON.stringify(comparisons.map(comp => [
      { src: path.relative(reportDir, comp.baseline), title: `${comp.viewport} - Baseline (Producción)` },
      { src: path.relative(reportDir, comp.staging), title: `${comp.viewport} - Staging` },
      { src: path.relative(reportDir, comp.diffPath), title: `${comp.viewport} - Diferencias` }
    ]))};

    let currentGroup = 0;
    let currentImage = 0;
    let scale = 1;
    let translateX = 0;
    let translateY = 0;
    let isDragging = false;
    let startX = 0;
    let startY = 0;
    let lastTranslateX = 0;
    let lastTranslateY = 0;

    function openLightbox(groupIndex, imageIndex) {
      currentGroup = groupIndex;
      currentImage = imageIndex;
      updateLightbox();
      document.getElementById('lightbox').classList.add('active');
      document.body.style.overflow = 'hidden';
    }

    function closeLightbox(event) {
      if (event.target === event.currentTarget || event.target.classList.contains('lightbox-close')) {
        document.getElementById('lightbox').classList.remove('active');
        document.body.style.overflow = 'auto';
      }
    }

    function navigateLightbox(event, direction) {
      event.stopPropagation();
      currentImage += direction;
      if (currentImage < 0) currentImage = imageGroups[currentGroup].length - 1;
      if (currentImage >= imageGroups[currentGroup].length) currentImage = 0;
      updateLightbox();
    }

    function updateLightbox() {
      const image = imageGroups[currentGroup][currentImage];
      const imgElement = document.getElementById('lightboxImage');
      const container = document.querySelector('.lightbox-content');
      const wrapper = document.querySelector('.lightbox-wrapper');
      
      imgElement.onload = function() {
        const naturalWidth = imgElement.naturalWidth;
        const naturalHeight = imgElement.naturalHeight;
        const containerWidth = container.clientWidth;
        const containerHeight = container.clientHeight;
        
        const scaleToFit = Math.min(
          containerWidth / naturalWidth,
          containerHeight / naturalHeight,
          1
        );
        
        const displayWidth = naturalWidth * scaleToFit;
        const displayHeight = naturalHeight * scaleToFit;
        
        imgElement.style.width = displayWidth + 'px';
        imgElement.style.height = displayHeight + 'px';
        
        wrapper.style.transform = 'translate(' + translateX + 'px, ' + translateY + 'px) scale(' + scale + ')';
        
        if (scale > 1) {
          imgElement.classList.add('zoomed');
          if (scale >= 2.5) {
            imgElement.classList.add('zoom-max');
          } else {
            imgElement.classList.remove('zoom-max');
          }
        } else {
          imgElement.classList.remove('zoomed');
          imgElement.classList.remove('zoom-max');
        }
      };
      
      imgElement.src = image.src;
      document.getElementById('lightboxTitle').textContent = image.title;
      document.getElementById('lightboxCounter').textContent = 
        (currentImage + 1) + ' / ' + imageGroups[currentGroup].length;
    }

    const imgElement = document.getElementById('lightboxImage');
    const container = document.querySelector('.lightbox-content');

    imgElement.addEventListener('click', (e) => {
      e.stopPropagation();
      if (!isDragging) {
        if (scale === 1) {
          scale = 1.5;
        } else if (scale === 1.5) {
          scale = 2.5;
        } else {
          scale = 1;
          translateX = 0;
          translateY = 0;
        }
        updateLightbox();
      }
    });

    imgElement.addEventListener('mousedown', (e) => {
      if (scale > 1) {
        isDragging = true;
        startX = e.clientX;
        startY = e.clientY;
        lastTranslateX = translateX;
        lastTranslateY = translateY;
        e.preventDefault();
      }
    });

    document.addEventListener('mousemove', (e) => {
      if (!isDragging) return;
      e.preventDefault();
      
      const deltaX = e.clientX - startX;
      const deltaY = e.clientY - startY;
      
      translateX = lastTranslateX + deltaX;
      translateY = lastTranslateY + deltaY;
      
      const wrapper = document.querySelector('.lightbox-wrapper');
      wrapper.style.transform = 'translate(' + translateX + 'px, ' + translateY + 'px) scale(' + scale + ')';
    });

    document.addEventListener('mouseup', () => {
      setTimeout(() => {
        isDragging = false;
      }, 100);
    });

    container.addEventListener('wheel', (e) => {
      e.preventDefault();
      
      const delta = e.deltaY > 0 ? -0.2 : 0.2;
      const newScale = Math.max(1, Math.min(3, scale + delta));
      
      if (newScale !== scale) {
        scale = newScale;
        if (scale === 1) {
          translateX = 0;
          translateY = 0;
        }
        updateLightbox();
      }
    });

    container.addEventListener('keydown', (e) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'PageUp', 'PageDown', 'Home', 'End', ' '].includes(e.key)) {
        e.preventDefault();
      }
    });

    document.addEventListener('keydown', (e) => {
      if (!document.getElementById('lightbox').classList.contains('active')) return;
      
      if (e.key === 'Escape') {
        document.getElementById('lightbox').classList.remove('active');
        document.body.style.overflow = 'auto';
      } else if (e.key === 'ArrowLeft') {
        navigateLightbox(e, -1);
      } else if (e.key === 'ArrowRight') {
        navigateLightbox(e, 1);
      }
    });
  </script>
</body>
</html>`;

  fs.writeFileSync(reportPath, html, 'utf8');
  console.log(`   ✅ Reporte generado: ${reportPath}`);
}

/**
 * Main
 */
async function main() {
  console.log('🎯 Visual Regression Testing - Magneto HR Jobs (Details)');
  console.log('='.repeat(80));
  console.log(`📧 Usuario: ${CONFIG.credentials.email}`);
  console.log(`📱 Viewports: ${CONFIG.viewports.map(v => v.name).join(', ')}`);
  console.log(`📁 Estructura:`);
  console.log(`   Baseline: ${CONFIG.outputDirs.baseline}`);
  console.log(`   Staging: ${CONFIG.outputDirs.staging}`);
  console.log(`   Diferencias: ${CONFIG.outputDirs.diff}`);
  console.log('='.repeat(80));

  const browser = await chromium.launch({ 
    headless: true
  });

  let baselineScreenshots = [];
  let stagingScreenshots = [];

  try {
    // BASELINE (Producción)
    console.log('\n📦 CAPTURANDO BASELINE (Producción)');
    console.log('='.repeat(80));
    
    const contextProd = await browser.newContext();
    const pageProd = await contextProd.newPage();
    
    await login(pageProd, CONFIG.production.url, CONFIG.production.jobsUrl, CONFIG.production.name);
    await navigateToJobs(pageProd, CONFIG.production.jobsUrl, CONFIG.production.name);
    baselineScreenshots = await captureScreenshots(pageProd, 'baseline');
    
    await contextProd.close();

    // STAGING
    console.log('\n🔧 CAPTURANDO STAGING');
    console.log('='.repeat(80));
    
    const contextStaging = await browser.newContext();
    const pageStaging = await contextStaging.newPage();
    
    await login(pageStaging, CONFIG.staging.url, CONFIG.staging.jobsUrl, CONFIG.staging.name);
    await navigateToJobs(pageStaging, CONFIG.staging.jobsUrl, CONFIG.staging.name);
    stagingScreenshots = await captureScreenshots(pageStaging, 'staging');
    
    await contextStaging.close();

    // COMPARACIÓN
    console.log('\n🔍 COMPARACIÓN DE IMÁGENES');
    console.log('='.repeat(80));
    
    const comparisons = [];
    
    for (let i = 0; i < baselineScreenshots.length; i++) {
      const baseline = baselineScreenshots[i];
      const staging = stagingScreenshots[i];
      
      const result = compareImages(baseline.path, staging.path, baseline.viewport);
      
      comparisons.push({
        viewport: baseline.viewport,
        baseline: baseline.path,
        staging: staging.path,
        diffPath: result.diffPath,
        diffPixels: result.diffPixels,
        totalPixels: result.totalPixels,
        diffPercentage: result.diffPercentage,
        isAcceptable: result.isAcceptable
      });
    }

    // REPORTE
    generateHTMLReport(comparisons);

    // RESUMEN FINAL
    console.log('\n' + '='.repeat(80));
    console.log('📋 RESUMEN FINAL');
    console.log('='.repeat(80));
    
    const acceptableCount = comparisons.filter(c => c.isAcceptable).length;
    const totalCount = comparisons.length;
    
    comparisons.forEach(comp => {
      const icon = comp.isAcceptable ? '✅' : '❌';
      console.log(`${icon} ${comp.viewport}: ${comp.diffPercentage.toFixed(2)}% diferencia`);
    });
    
    console.log('\n' + '='.repeat(80));
    console.log(`📊 Total: ${acceptableCount}/${totalCount} viewports aceptables`);
    console.log(`📁 Reporte HTML: MagnetoDiferencias/JobsDiferencias/ReporteJobsDetails.html`);
    console.log('='.repeat(80));

  } catch (error) {
    console.error('\n💥 ERROR:', error.message);
    console.error(error.stack);
  } finally {
    await browser.close();
  }

  console.log('\n✨ Proceso completado\n');
}

main();

