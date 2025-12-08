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
    { name: 'Desktop', width: 1920, height: 1080 },
    { name: 'Tablet', width: 768, height: 1024 },
    { name: 'Movil', width: 375, height: 1200 }
  ],
  components: [
    {
      id: 'vista-general',
      name: 'Vista General',
      outputDirs: {
        baseline: './MagnetoAppBaseline/JobsBaseline/JobsVistaGeneral',
        staging: './MagnetoStaging/JobsStaging/JobsVistaGeneral',
        diff: './MagnetoDiferencias/JobsDiferencias/JobsVistaGeneral'
      },
      captureAction: async (page, envName) => {
        console.log(`   📋 Capturando vista general completa...`);
        await page.waitForTimeout(1500);
        await page.evaluate(async () => {
          await new Promise((resolve) => {
            let totalHeight = 0;
            const distance = 500;
            const timer = setInterval(() => {
              window.scrollBy(0, distance);
              totalHeight += distance;
              if (totalHeight >= document.body.scrollHeight) {
                clearInterval(timer);
                window.scrollTo(0, 0);
                setTimeout(resolve, 50);
              }
            }, 50);
          });
        });
      }
    },
    {
      id: 'filtros-1',
      name: 'Filtros',
      outputDirs: {
        baseline: './MagnetoAppBaseline/JobsBaseline/JobsFiltros1',
        staging: './MagnetoStaging/JobsStaging/JobsFiltros1',
        diff: './MagnetoDiferencias/JobsDiferencias/JobsFiltros1'
      },
      captureAction: async (page, envName) => {
        console.log(`   🔍 Abriendo panel de filtros...`);
        try {
          await page.click('button:has-text("Search and Filter Posts")').catch(() => {});
          await page.waitForTimeout(300);
          
          const filterInput = await page.$('input[placeholder*="Search"]');
          if (filterInput) {
            await filterInput.click();
          }
          
          await page.waitForTimeout(1000);
        } catch (error) {
          console.log(`   ⚠️  Error al abrir filtros: ${error.message}`);
        }
      }
    },
    {
      id: 'opciones',
      name: 'Opciones',
      outputDirs: {
        baseline: './MagnetoAppBaseline/JobsBaseline/JobsOpciones',
        staging: './MagnetoStaging/JobsStaging/JobsOpciones',
        diff: './MagnetoDiferencias/JobsDiferencias/JobsOpciones'
      },
      captureAction: async (page, envName) => {
        console.log(`   ⋮ Abriendo menú de opciones (3 puntos verticales)...`);
        try {
          const threeDotsButton = await page.$('button[data-slot="dropdown-menu-trigger"]').catch(() => null) ||
                                 await page.$('button[aria-haspopup="menu"]').catch(() => null) ||
                                 await page.$('button svg.lucide-ellipsis-vertical').catch(() => null);
          
          if (threeDotsButton) {
            await threeDotsButton.click();
            console.log(`   ✓ Click en botón de 3 puntos verticales exitoso`);
          } else {
            const clicked = await page.evaluate(() => {
              const buttons = Array.from(document.querySelectorAll('button'));
              const menuButton = buttons.find(btn => {
                const svg = btn.querySelector('svg');
                if (svg) {
                  const circles = svg.querySelectorAll('circle');
                  if (circles.length === 3) {
                    const hasVerticalDots = Array.from(circles).some(c => 
                      c.getAttribute('cy') === '5' || c.getAttribute('cy') === '12' || c.getAttribute('cy') === '19'
                    );
                    return hasVerticalDots;
                  }
                }
                return false;
              });
              
              if (menuButton) {
                menuButton.click();
                return true;
              }
              return false;
            });
            
            if (clicked) {
              console.log(`   ✓ Menú de opciones abierto`);
            }
          }
          
          await page.waitForTimeout(800);
        } catch (error) {
          console.log(`   ⚠️  Error al abrir menú: ${error.message}`);
        }
      }
    },
    {
      id: 'details',
      name: 'Jobs Details',
      outputDirs: {
        baseline: './MagnetoAppBaseline/JobsBaseline/JobsDetails',
        staging: './MagnetoStaging/JobsStaging/JobsDetails',
        diff: './MagnetoDiferencias/JobsDiferencias/JobsDetails'
      },
      captureAction: async (page, envName) => {
        console.log(`   🔗 Navegando a página de detalles del job...`);
        try {
          // Determinar el selector según el ambiente
          let targetUrl;
          
          if (envName === 'Producción') {
            targetUrl = 'https://app.magnetohr.com/company/jobs/details/8550';
          } else {
            targetUrl = 'https://stagingfront.magnetohr.com/en/company/jobs/details/8521';
          }
          
          // Navegar directamente (más rápido y confiable)
          console.log(`   🔗 Navegando directamente a ${targetUrl}...`);
          await page.goto(targetUrl, { waitUntil: 'domcontentloaded', timeout: 30000 });
          await page.waitForTimeout(1000);
          await page.waitForLoadState('networkidle', { timeout: 5000 }).catch(() => {});
          
          // Scroll optimizado en la página de detalles para cargar contenido lazy
          await page.evaluate(async () => {
            await new Promise((resolve) => {
              let totalHeight = 0;
              const distance = 500;
              const timer = setInterval(() => {
                window.scrollBy(0, distance);
                totalHeight += distance;
                if (totalHeight >= document.body.scrollHeight) {
                  clearInterval(timer);
                  window.scrollTo(0, 0);
                  setTimeout(resolve, 50);
                }
              }, 50);
            });
          });
          
          await page.waitForTimeout(500);
          
        } catch (error) {
          console.log(`   ⚠️  Error al navegar a detalles: ${error.message}`);
          console.log(`   🔄 Intentando navegación directa...`);
          
          try {
            const targetUrl = envName === 'Producción' 
              ? 'https://app.magnetohr.com/company/jobs/details/8550'
              : 'https://stagingfront.magnetohr.com/en/company/jobs/details/8521';
            
            await page.goto(targetUrl, { waitUntil: 'domcontentloaded', timeout: 30000 });
            await page.waitForTimeout(1000);
            await page.waitForLoadState('networkidle', { timeout: 5000 }).catch(() => {});
            console.log(`   ✓ Navegación directa exitosa`);
          } catch (navError) {
            console.log(`   ❌ Error en navegación directa: ${navError.message}`);
          }
        }
      }
    }
  ],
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
 * Navega y prepara la página según el componente
 */
async function navigateToJobs(page, jobsUrl, component, envName) {
  console.log(`\n📄 Preparando página de Jobs (${component.name})...`);
  
  await page.waitForLoadState('domcontentloaded', { timeout: 5000 }).catch(() => {});
  await page.waitForTimeout(500);
  
  // Ejecutar acción específica del componente
  await component.captureAction(page, envName);
  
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
  
  await page.waitForTimeout(300);
  console.log(`   ✅ Página preparada`);
}

/**
 * Captura screenshots en todos los viewports
 */
async function captureScreenshots(page, environment, component) {
  const screenshots = [];
  const outputDir = environment === 'baseline' ? component.outputDirs.baseline : component.outputDirs.staging;
  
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
    await page.waitForTimeout(500);
    
    // Scroll optimizado más rápido
    await page.evaluate(async () => {
      const scrollStep = 500;
      const scrollDelay = 50;
      const maxScroll = document.documentElement.scrollHeight;
      
      for (let i = 0; i < maxScroll; i += scrollStep) {
        window.scrollTo(0, i);
        await new Promise(resolve => setTimeout(resolve, scrollDelay));
      }
      
      window.scrollTo(0, 0);
      await new Promise(resolve => setTimeout(resolve, 200));
    });
    
    // Forzar visibilidad completa y optimizar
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
    
    await page.waitForTimeout(300);
    
    // Nombre descriptivo
    const envPrefix = environment === 'baseline' ? 'MagnetoAppBaseline' : 'MagnetoStaging';
    const componentNameMap = {
      'vista-general': 'JobsVistaGeneral',
      'filtros-1': 'JobsFiltros1',
      'opciones': 'JobsOpciones',
      'details': 'JobsDetails'
    };
    const componentName = componentNameMap[component.id] || 'JobsFiltros1';
    const filename = `${envPrefix}_JobsBaseline_${componentName}_${viewport.name}.png`;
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
 * Compara dos imágenes y genera el diff
 */
function compareImages(baselinePath, stagingPath, viewport, component) {
  console.log(`\n   🔍 Comparando: ${viewport}...`);
  
  const diffDir = path.join(component.outputDirs.diff, viewport);
  if (!fs.existsSync(diffDir)) {
    fs.mkdirSync(diffDir, { recursive: true });
  }
  
  const componentNameMap = {
    'vista-general': 'JobsVistaGeneral',
    'filtros-1': 'JobsFiltros1',
    'opciones': 'JobsOpciones',
    'details': 'JobsDetails'
  };
  const componentName = componentNameMap[component.id] || 'JobsFiltros1';
  const diffFilename = `MagnetoDiferencias_JobsDiferencias_${componentName}_${viewport}.png`;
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
 * Genera reporte HTML unificado con tabs
 */
function generateHTMLReport(allComparisons) {
  console.log('\n📊 Generando reporte HTML unificado...');
  
  const reportDir = './MagnetoDiferencias/JobsDiferencias';
  if (!fs.existsSync(reportDir)) {
    fs.mkdirSync(reportDir, { recursive: true });
  }
  
  const reportPath = path.join(reportDir, 'ReporteJobs.html');
  
  const html = `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Reporte Visual Regression - Magneto HR Jobs</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      background: #f4f6f9;
      padding: 2rem;
    }
    .container { max-width: 1600px; margin: 0 auto; }
    
    /* HEADER */
    .header {
      display: flex;
      align-items: center;
      gap: 1.5rem;
      margin-bottom: 2rem;
    }
    .back-button {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: 48px;
      height: 48px;
      background: white;
      border: 2px solid #e5e9f0;
      border-radius: 12px;
      cursor: pointer;
      transition: all 0.2s;
      text-decoration: none;
      flex-shrink: 0;
    }
    .back-button:hover {
      background: #1e3a5f;
      border-color: #1e3a5f;
    }
    .back-button svg {
      width: 24px;
      height: 24px;
      stroke: #1e3a5f;
      transition: stroke 0.2s;
    }
    .back-button:hover svg {
      stroke: white;
    }
    .logo {
      height: 32px;
      width: auto;
      min-height: 28px;
    }
    h1 {
      color: #1e3a5f;
      flex: 1;
      font-size: 2rem;
      font-weight: 600;
      margin: 0;
    }
    
    /* TABS */
    .tabs-container {
      background: white;
      border-radius: 12px;
      padding: 1.5rem;
      margin-bottom: 2rem;
      box-shadow: 0 2px 8px rgba(0,0,0,0.08);
      border: 1px solid #e5e9f0;
    }
    .tabs-header {
      display: flex;
      gap: 0.5rem;
      border-bottom: 2px solid #e5e9f0;
      margin-bottom: 1.5rem;
    }
    .tab-button {
      padding: 0.75rem 1.5rem;
      border: none;
      background: transparent;
      color: #64748b;
      font-weight: 600;
      font-size: 1rem;
      cursor: pointer;
      border-bottom: 3px solid transparent;
      transition: all 0.2s;
      margin-bottom: -2px;
    }
    .tab-button:hover {
      color: #1e3a5f;
      background: #f8fafc;
    }
    .tab-button.active {
      color: #1e3a5f;
      border-bottom-color: #1e3a5f;
    }
    .tab-content {
      display: none;
    }
    .tab-content.active {
      display: block;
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
      padding: 1rem;
      border-bottom: 2px solid #e5e9f0;
      font-weight: 600;
      display: flex;
      align-items: center;
      justify-content: space-between;
      cursor: pointer;
      background: #f8fafc;
      border-radius: 8px 8px 0 0;
      transition: background 0.2s;
    }
    .viewport-title:hover {
      background: #f1f5f9;
    }
    .viewport-title .title-content {
      display: flex;
      align-items: center;
      gap: 0.75rem;
      flex: 1;
    }
    .viewport-title .chevron {
      width: 24px;
      height: 24px;
      stroke: #1e3a5f;
      transition: transform 0.3s ease;
    }
    .viewport-title.collapsed .chevron {
      transform: rotate(-90deg);
    }
    .viewport-content {
      max-height: 5000px;
      opacity: 1;
      overflow: hidden;
      transition: max-height 0.4s ease, opacity 0.3s ease, margin-bottom 0.4s ease;
      margin-bottom: 1.5rem;
    }
    .viewport-content.collapsed {
      max-height: 0;
      opacity: 0;
      margin-bottom: 0;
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
    
    @media (max-width: 768px) {
      .header {
        flex-direction: column;
        gap: 1rem;
        padding: 1rem;
      }
      
      .logo {
        height: 28px;
        min-height: 24px;
      }
      
      h1 {
        font-size: 1.5rem;
      }
      
      .tabs-header {
        flex-direction: column;
        gap: 0.5rem;
      }
      
      .tab-button {
        width: 100%;
        text-align: center;
      }
      
      .stats {
        grid-template-columns: 1fr;
        gap: 1rem;
      }
      
      .images-grid {
        grid-template-columns: 1fr;
        gap: 1rem;
      }
    }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <a href="../../index.html" class="back-button" title="Regresar al inicio">
        <svg viewBox="0 0 24 24" fill="none" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <path d="M19 12H5M12 19l-7-7 7-7"/>
        </svg>
      </a>
      <img src="../../src/images/Recurso-logo.svg" alt="Magneto HR Logo" class="logo">
      <h1>Visual Regression Testing - Jobs</h1>
    </div>
    
    <div class="tabs-container">
      <div class="tabs-header">
        ${Object.keys(allComparisons).map((componentKey, index) => `
          <button class="tab-button ${index === 0 ? 'active' : ''}" onclick="switchTab('${componentKey}')">
            ${allComparisons[componentKey].name}
          </button>
        `).join('')}
      </div>
      
      ${Object.entries(allComparisons).map(([componentKey, data], tabIndex) => `
        <div class="tab-content ${tabIndex === 0 ? 'active' : ''}" id="tab-${componentKey}">
          <div class="summary">
            <h2>Dashboard - ${data.name}</h2>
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
                  <div class="stat-value">${data.comparisons.length}</div>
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
                  <div class="stat-value">${data.comparisons.filter(c => c.isAcceptable).length}</div>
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
                  <div class="stat-value">${data.comparisons.filter(c => !c.isAcceptable).length}</div>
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
                  <div class="stat-value">${data.comparisons.reduce((acc, c) => acc + c.diffPixels, 0).toLocaleString()}</div>
                  <div class="stat-label">Píxeles con<br>Diferencias</div>
                </div>
              </div>
            </div>
          </div>
          
          ${data.comparisons.map((comp, compIndex) => `
            <div class="comparison-section">
              <div class="viewport-title collapsed" onclick="toggleViewport(this)">
                <div class="title-content">
                  <svg class="chevron" viewBox="0 0 24 24" fill="none" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <polyline points="6 9 12 15 18 9"></polyline>
                  </svg>
                  <span>${comp.viewport}</span>
                </div>
                <span class="status-badge ${comp.isAcceptable ? 'badge-success' : 'badge-warning'}">
                  ${comp.isAcceptable ? '✓ ACEPTABLE' : '⚠ REVISAR'}
                </span>
              </div>
              <div class="viewport-content collapsed">
                <p class="info-text">
                  <strong>Diferencia:</strong> ${comp.diffPercentage.toFixed(2)}% 
                  (${comp.diffPixels.toLocaleString()} de ${comp.totalPixels.toLocaleString()} píxeles)
                </p>
                <div class="images-grid">
                  <div class="image-container">
                    <div class="image-label">Producción (Baseline)</div>
                    <div class="image-wrapper" onclick="openLightbox('${componentKey}', ${compIndex}, 0)">
                      <img src="${path.relative(reportDir, comp.baseline)}" alt="Baseline ${comp.viewport}">
                    </div>
                  </div>
                  <div class="image-container">
                    <div class="image-label">Staging</div>
                    <div class="image-wrapper" onclick="openLightbox('${componentKey}', ${compIndex}, 1)">
                      <img src="${path.relative(reportDir, comp.staging)}" alt="Staging ${comp.viewport}">
                    </div>
                  </div>
                  <div class="image-container">
                    <div class="image-label">Diferencias</div>
                    <div class="image-wrapper" onclick="openLightbox('${componentKey}', ${compIndex}, 2)">
                      <img src="${path.relative(reportDir, comp.diffPath)}" alt="Diff ${comp.viewport}">
                    </div>
                  </div>
                </div>
              </div>
            </div>
          `).join('')}
        </div>
      `).join('')}
    </div>
    
    <div class="footer">
      <p>Generado: ${new Date().toLocaleString('es-ES')}</p>
      <p>MAGNETOHR © 2025 - Visual Regression Testing</p>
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
    const allImageGroups = ${JSON.stringify(
      Object.fromEntries(
        Object.entries(allComparisons).map(([key, data]) => [
          key,
          data.comparisons.map(comp => [
            { src: path.relative(reportDir, comp.baseline), title: `${comp.viewport} - Baseline (Producción)` },
            { src: path.relative(reportDir, comp.staging), title: `${comp.viewport} - Staging` },
            { src: path.relative(reportDir, comp.diffPath), title: `${comp.viewport} - Diferencias` }
          ])
        ])
      )
    )};

    let currentComponent = '${Object.keys(allComparisons)[0]}';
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

    function switchTab(componentKey) {
      document.querySelectorAll('.tab-button').forEach(btn => btn.classList.remove('active'));
      document.querySelectorAll('.tab-content').forEach(content => content.classList.remove('active'));
      
      event.target.classList.add('active');
      document.getElementById('tab-' + componentKey).classList.add('active');
      
      currentComponent = componentKey;
    }

    function toggleViewport(element) {
      element.classList.toggle('collapsed');
      const content = element.nextElementSibling;
      content.classList.toggle('collapsed');
    }

    function openLightbox(componentKey, groupIndex, imageIndex) {
      currentComponent = componentKey;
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
      const imageGroups = allImageGroups[currentComponent];
      if (currentImage < 0) currentImage = imageGroups[currentGroup].length - 1;
      if (currentImage >= imageGroups[currentGroup].length) currentImage = 0;
      updateLightbox();
    }

    function updateLightbox() {
      const imageGroups = allImageGroups[currentComponent];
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
 * Main - Procesa todos los componentes
 */
async function main() {
  console.log('🎯 Visual Regression Testing - Magneto HR Jobs (Todos los componentes)');
  console.log('='.repeat(80));
  console.log(`📧 Usuario: ${CONFIG.credentials.email}`);
  console.log(`📱 Viewports: ${CONFIG.viewports.map(v => v.name).join(', ')}`);
  console.log(`🧩 Componentes: ${CONFIG.components.map(c => c.name).join(', ')}`);
  console.log('='.repeat(80));

  const browser = await chromium.launch({ headless: true });
  const allComparisons = {};

  try {
    // Procesar cada componente
    for (const component of CONFIG.components) {
      console.log(`\n${'='.repeat(80)}`);
      console.log(`🧩 PROCESANDO COMPONENTE: ${component.name.toUpperCase()}`);
      console.log(`${'='.repeat(80)}`);

      let baselineScreenshots = [];
      let stagingScreenshots = [];

      // BASELINE
      console.log('\n📦 CAPTURANDO BASELINE (Producción)');
      const contextProd = await browser.newContext();
      const pageProd = await contextProd.newPage();
      
      await login(pageProd, CONFIG.production.url, CONFIG.production.jobsUrl, CONFIG.production.name);
      await navigateToJobs(pageProd, CONFIG.production.jobsUrl, component, CONFIG.production.name);
      baselineScreenshots = await captureScreenshots(pageProd, 'baseline', component);
      
      await contextProd.close();

      // STAGING
      console.log('\n🔧 CAPTURANDO STAGING');
      const contextStaging = await browser.newContext();
      const pageStaging = await contextStaging.newPage();
      
      await login(pageStaging, CONFIG.staging.url, CONFIG.staging.jobsUrl, CONFIG.staging.name);
      await navigateToJobs(pageStaging, CONFIG.staging.jobsUrl, component, CONFIG.staging.name);
      stagingScreenshots = await captureScreenshots(pageStaging, 'staging', component);
      
      await contextStaging.close();

      // COMPARACIÓN
      console.log('\n🔍 COMPARACIÓN DE IMÁGENES');
      const comparisons = [];
      
      for (let i = 0; i < baselineScreenshots.length; i++) {
        const baseline = baselineScreenshots[i];
        const staging = stagingScreenshots[i];
        
        const result = compareImages(baseline.path, staging.path, baseline.viewport, component);
        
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

      allComparisons[component.id] = {
        name: component.name,
        comparisons: comparisons
      };

      // RESUMEN POR COMPONENTE
      console.log(`\n📋 RESUMEN - ${component.name}`);
      console.log('='.repeat(80));
      
      const acceptableCount = comparisons.filter(c => c.isAcceptable).length;
      const totalCount = comparisons.length;
      
      comparisons.forEach(comp => {
        const icon = comp.isAcceptable ? '✅' : '❌';
        console.log(`${icon} ${comp.viewport}: ${comp.diffPercentage.toFixed(2)}% diferencia`);
      });
      
      console.log(`\n📊 ${component.name}: ${acceptableCount}/${totalCount} viewports aceptables`);
    }

    // REPORTE UNIFICADO
    generateHTMLReport(allComparisons);

    // RESUMEN FINAL
    console.log('\n' + '='.repeat(80));
    console.log('📋 RESUMEN FINAL - TODOS LOS COMPONENTES');
    console.log('='.repeat(80));
    
    Object.entries(allComparisons).forEach(([key, data]) => {
      const acceptable = data.comparisons.filter(c => c.isAcceptable).length;
      const total = data.comparisons.length;
      console.log(`📦 ${data.name}: ${acceptable}/${total} viewports aceptables`);
    });
    
    console.log('\n' + '='.repeat(80));
    console.log(`📁 Reporte HTML: MagnetoDiferencias/JobsDiferencias/ReporteJobs.html`);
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
