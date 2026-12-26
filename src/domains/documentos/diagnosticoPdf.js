const path = require('node:path');
const fs = require('node:fs/promises');
const { randomUUID } = require('node:crypto');
const raiz = path.resolve(__dirname, '../../..');
require('dotenv').config({ path: path.join(raiz, '.env') });

const { PDFDocument } = require('pdf-lib');
const { abrirNavegador } = require('./navegador');
const { leerPdf, validarPdf } = require('./validaciones');
const { generarCartaAceptacionPdf } = require('../cartas-aceptacion/services/cartaAceptacionPdf.service');
const { generarCartaTerminoPdf } = require('../cartas-termino/services/cartaTerminoPdf.service');
const { generarCertificadoFinalPdf } = require('../certificados-finales/services/certificadoFinalPdf.service');
const { generarPlanServicioSocialPdf } = require('../plan/services/planPdf.service');

async function comprobar(nombre, tarea) {
  try {
    const detalle = await tarea();
    console.log('OK', nombre, detalle || '');
  } catch (error) {
    process.exitCode = 1;
    console.error('ERROR', nombre, error.message);
  }
}

async function verificar(bytes, carpetas, minimo = 1) {
  const pdf = Buffer.from(bytes);
  await validarPdf(pdf);
  const paginas = (await PDFDocument.load(pdf)).getPageCount();
  if (paginas < minimo) throw new Error('Faltan páginas en el documento');
  for (const carpeta of carpetas) {
    await comprobar(carpeta, async () => {
      const archivo = path.join(raiz, carpeta, '.ssu-' + randomUUID() + '.tmp');
      const fichero = await fs.open(archivo, 'wx', 0o600);
      try {
        try {
          await fichero.writeFile(pdf);
          await fichero.sync();
        } finally {
          await fichero.close();
        }
        if (!(await leerPdf(archivo)).equals(pdf)) throw new Error('Lectura distinta del original');
      } finally {
        await fs.unlink(archivo);
      }
    });
  }
  return paginas + ' pág.';
}

async function ejecutar() {
  console.log('Node', process.version, process.platform);
  await comprobar('BASE_URL', () => {
    const url = URL.parse(process.env.BASE_URL);
    if (!url || !['http:', 'https:'].includes(url.protocol)) throw new Error('URL inválida');
    if (process.argv.includes('--produccion') &&
        (url.protocol !== 'https:' || /^(localhost$|127\.|0\.0\.0\.0$|\[::1\]$)/.test(url.hostname))) {
      throw new Error('Se espera una URL HTTPS de producción');
    }
  });

  const datos = {
    nombreFacultad: 'FACULTAD DE PRUEBA', nombrePrograma: 'PROGRAMA DE PRUEBA',
    nombreEstudiante: 'DIAGNÓSTICO SSU SIN VALIDEZ', nombreDocente: 'DOCENTE DE PRUEBA',
    nombreLabor: 'LABOR DE PRUEBA', fecha: new Date(),
    urlVerificacion: 'https://example.invalid/ssu-diagnostico',
    firmaDataUri: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII='
  };
  await comprobar('Navegador', async () => {
    const browser = await abrirNavegador({ headless: true, args: ['--no-sandbox', '--disable-setuid-sandbox'] });
    try {
      const tipos = [
        ['Aceptación', generarCartaAceptacionPdf, ['uploads/cartas_aceptacion']],
        ['Término', generarCartaTerminoPdf, ['uploads/cartas_termino', 'uploads/cartas_termino_integrantes']],
        ['Certificado', generarCertificadoFinalPdf, ['uploads/certificados_finales', 'uploads/certificados_finales_miembros']]
      ];
      for (const [nombre, generar, carpetas] of tipos) {
        await comprobar(nombre, async () => verificar(await generar({ ...datos, browser }), carpetas));
      }
      return await browser.version();
    } finally {
      await browser.close();
    }
  });

  await comprobar('Plan con cronograma y convenio', async () => {
    const doc = await PDFDocument.create();
    doc.addPage().drawText('CONVENIO SIN VALIDEZ');
    const convenio = Buffer.from(await doc.save());
    await verificar(convenio, ['privado/borradores_plan']);
    const plan = await generarPlanServicioSocialPdf({
      ...datos, nombreCompleto: datos.nombreEstudiante, codigoUniversitario: '0000000000',
      nombreLaborSocial: datos.nombreLabor,
      actividades: [{ actividad: 'Prueba', justificacion: 'Diagnóstico', fecha: '2026-01-01',
        fechaFin: '2026-01-05', horas: 10, resultados: 'Prueba' }]
    }, [convenio]);
    return verificar(plan, ['uploads/planes_labor_social'], 4);
  });
  console.log(process.exitCode ? 'Diagnóstico con errores' : 'Diagnóstico PDF correcto');
}

ejecutar().catch(error => {
  console.error(error.message);
  process.exitCode = 1;
});
