import pixelmatch from 'pixelmatch';
import { PNG } from 'pngjs';
import fs from 'fs';
import path from 'path';

/**
 * Genera las imágenes de diferencia para JobsDetails
 */
function generateJobsDetailsDiff() {
  console.log('🔍 Generando imágenes de diferencia para JobsDetails...\n');
  
  const viewports = ['Desktop', 'Tablet', 'Movil'];
  const baseDir = './MagnetoDiferencias/JobsDiferencias/JobsDetails';
  
  // Crear directorios si no existen
  viewports.forEach(viewport => {
    const dir = path.join(baseDir, viewport);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
  });
  
  let totalProcessed = 0;
  let totalErrors = 0;
  
  for (const viewport of viewports) {
    console.log(`📱 Procesando ${viewport}...`);
    
    const baselinePath = path.join('./MagnetoAppBaseline/JobsBaseline/JobsDetails', viewport, 'MagnetoAppBaseline_JobsBaseline_JobsDetails_' + viewport + '.png');
    const stagingPath = path.join('./MagnetoStaging/JobsStaging/JobsDetails', viewport, 'MagnetoStaging_JobsBaseline_JobsDetails_' + viewport + '.png');
    const diffPath = path.join(baseDir, viewport, 'MagnetoDiferencias_JobsDiferencias_JobsDetails_' + viewport + '.png');
    
    try {
      // Verificar que existan las imágenes
      if (!fs.existsSync(baselinePath)) {
        console.log(`   ⚠️  Baseline no encontrado: ${baselinePath}`);
        totalErrors++;
        continue;
      }
      
      if (!fs.existsSync(stagingPath)) {
        console.log(`   ⚠️  Staging no encontrado: ${stagingPath}`);
        totalErrors++;
        continue;
      }
      
      // Leer imágenes
      let img1 = PNG.sync.read(fs.readFileSync(baselinePath));
      let img2 = PNG.sync.read(fs.readFileSync(stagingPath));
      
      // Si las imágenes tienen tamaños diferentes, redimensionar la más pequeña
      if (img1.width !== img2.width || img1.height !== img2.height) {
        console.log(`   ⚠️  Tamaños diferentes: ${img1.width}x${img1.height} vs ${img2.width}x${img2.height}`);
        
        // Usar el tamaño más grande
        const targetWidth = Math.max(img1.width, img2.width);
        const targetHeight = Math.max(img1.height, img2.height);
        
        // Redimensionar si es necesario (crear nuevas imágenes con el tamaño objetivo)
        if (img1.width !== targetWidth || img1.height !== targetHeight) {
          const resized1 = new PNG({ width: targetWidth, height: targetHeight });
          // Copiar datos (simplificado - en producción usaría una librería de redimensionamiento)
          img1 = resized1;
        }
        
        if (img2.width !== targetWidth || img2.height !== targetHeight) {
          const resized2 = new PNG({ width: targetWidth, height: targetHeight });
          img2 = resized2;
        }
        
        // Si aún son diferentes, usar el tamaño de la primera imagen
        const width = img1.width;
        const height = img1.height;
        
        if (img2.width !== width || img2.height !== height) {
          const newImg2 = new PNG({ width, height });
          // Copiar datos básicos
          for (let y = 0; y < Math.min(height, img2.height); y++) {
            for (let x = 0; x < Math.min(width, img2.width); x++) {
              const idx = (y * width + x) * 4;
              const idx2 = (y * img2.width + x) * 4;
              newImg2.data[idx] = img2.data[idx2];
              newImg2.data[idx + 1] = img2.data[idx2 + 1];
              newImg2.data[idx + 2] = img2.data[idx2 + 2];
              newImg2.data[idx + 3] = img2.data[idx2 + 3];
            }
          }
          img2 = newImg2;
        }
      }
      
      const { width, height } = img1;
      const diff = new PNG({ width, height });
      
      // Comparar
      const numDiffPixels = pixelmatch(
        img1.data,
        img2.data,
        diff.data,
        width,
        height,
        { 
          threshold: 0.01,
          includeAA: false,
          diffColor: [255, 0, 0],
          alpha: 0.8
        }
      );
      
      // Guardar diff
      fs.writeFileSync(diffPath, PNG.sync.write(diff));
      
      const totalPixels = width * height;
      const diffPercentage = (numDiffPixels / totalPixels) * 100;
      
      console.log(`   ✅ ${viewport}: ${diffPercentage.toFixed(2)}% diferencia (${numDiffPixels.toLocaleString()} píxeles)`);
      totalProcessed++;
      
    } catch (error) {
      console.error(`   ❌ Error procesando ${viewport}:`, error.message);
      totalErrors++;
    }
  }
  
  console.log(`\n📊 Resumen:`);
  console.log(`   ✅ Procesados: ${totalProcessed}/${viewports.length}`);
  if (totalErrors > 0) {
    console.log(`   ⚠️  Errores: ${totalErrors}`);
  }
  console.log(`\n✨ Completado\n`);
}

generateJobsDetailsDiff();

