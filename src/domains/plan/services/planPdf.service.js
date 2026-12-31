const fs = require('fs/promises');
const path = require('path');
const Handlebars = require('handlebars');
const { abrirNavegador } = require('../../documentos/navegador');
const { PDFDocument, StandardFonts, rgb } = require('pdf-lib');

const planTemplatePath = path.join(
  __dirname,
  '../../../templates/trabajo-social/plan-servicio-social.hbs'
);

const cronogramaTemplatePath = path.join(
  __dirname,
  '../../../templates/trabajo-social/cronograma-servicio-social.hbs'
);
const logoPath = path.join(
  __dirname,
  '../../../../images/logonuevo.png'
);

const fileToDataUri = async (filePath, mimeType) => {
  const file = await fs.readFile(filePath);
  return `data:${mimeType};base64,${file.toString('base64')}`;
};

const renderTemplate = async (templatePath, data) => {
  const source = await fs.readFile(templatePath, 'utf8');
  const template = Handlebars.compile(source);
  return template(data);
};

const generarPdfDesdeHtml = async (browser, html) => {
  const page = await browser.newPage();

  try {
    await page.setContent(html, {
      // Las plantillas son locales y el logo va incrustado en el HTML.
      waitUntil: 'load',
    });

    await page.emulateMediaType('print');

    const cabe = await page.evaluate(async () => {
      const intro = document.querySelector('.introduccion');
      if (!intro) return true;
      await document.fonts.ready;
      // A4 con 25 mm arriba y abajo, dejando 2 mm para redondeos de impresión.
      const alto = 245 * 96 / 25.4;
      for (const formato of ['12pt/1.4', '12pt/1.3', '11.5pt/1.3', '11pt/1.25']) {
        const [tamano, interlineado] = formato.split('/');
        intro.style.fontSize = tamano;
        intro.style.lineHeight = interlineado;
        if (intro.getBoundingClientRect().height <= alto) return true;
      }
      return false;
    });
    if (!cabe) {
      const error = new Error('La introducción supera una página. Acorta el texto en Información general y vuelve a generar el PDF.');
      error.status = 400;
      throw error;
    }

    const pdf = await page.pdf({
      printBackground: true,
      preferCSSPageSize: true,
    });

    return Buffer.from(pdf);
  } finally {
    await page.close();
  }
};

const fechaImpresa = valor => String(valor ?? '').replace(/^(\d{4})-(\d{2})-(\d{2})$/, '$3/$2/$1');

const normalizarActividades = (actividades = []) => {
  return actividades.map((actividad) => ({
    actividad: actividad.actividad || '',
    justificacion: actividad.justificacion || '',
    fecha: fechaImpresa(actividad.fecha),
    fechaFin: fechaImpresa(actividad.fechaFin || actividad.fecha_fin_primero || actividad.fecha_fin),
    horas: actividad.horas ?? '',
    resultados: actividad.resultados || '',
  }));
};

const unirPdfs = async (pdfs) => {
  const documentoFinal = await PDFDocument.create();

  let cantidad = 0;
  for (const [indice, pdfBuffer] of pdfs.entries()) {
    if (!pdfBuffer) continue;

    const documento = await PDFDocument.load(pdfBuffer);

    if (indice < 2) cantidad += documento.getPageCount();
    const paginas = await documentoFinal.copyPages(
      documento,
      documento.getPageIndices()
    );

    paginas.forEach((pagina) => documentoFinal.addPage(pagina));
  }

  // Numerar solo las páginas generadas, sin superponer contenido al convenio.
  const fuente = await documentoFinal.embedFont(StandardFonts.Helvetica);
  const paginas = documentoFinal.getPages();
  const color = rgb(0.19, 0.29, 0.39);
  for (let i = 1; i < cantidad; i++) {
    const pagina = paginas[i];
    const derecha = pagina.getWidth() - 25 * 72 / 25.4;
    const izquierda = 30 * 72 / 25.4;
    const pie = 'Página ' + (i + 1) + ' de ' + cantidad;
    const estilo = { font: fuente, size: 9, y: 34, color };
    pagina.drawLine({ start: { x: izquierda, y: 50 }, end: { x: derecha, y: 50 }, thickness: 0.5, color });
    pagina.drawText('Universidad de Huánuco  |  Servicio Social', { ...estilo, x: izquierda });
    pagina.drawText(pie, { ...estilo, x: derecha - fuente.widthOfTextAtSize(pie, 9) });
  }
  documentoFinal.setTitle('Plan de Servicio Social - Universidad de Huánuco');
  const resultado = await documentoFinal.save();

  return Buffer.from(resultado);
};

const generarPlanServicioSocialPdf = async (
  data,
  anexosPdf = []
) => {
  let browser;

  try {
    const actividades = normalizarActividades(data.actividades);

    if (actividades.length === 0) {
      const error = new Error(
        'El plan debe contener al menos una actividad'
      );
      error.status = 400;
      throw error;
    }

    const logoDataUri = await fileToDataUri(
      logoPath,
      'image/png'
    );

    const contenido = Object.fromEntries(Object.entries(data).map(([campo, valor]) => [
      campo, typeof valor === 'string' ? valor.trim().replace(/(?:[ \t]*\r?\n)+/g, '\n') : valor,
    ]));
    const [htmlPlan, htmlCronograma] = await Promise.all([
      renderTemplate(planTemplatePath, {
        ...contenido, logoDataUri,
        fechaPresentacion: fechaImpresa(contenido.fechaPresentacion),
        anio: data.anio || new Date().getFullYear(),
      }),
      renderTemplate(cronogramaTemplatePath, {
        actividades, convenio: anexosPdf.length > 0,
        totalHoras: actividades.every(a => a.horas)
          ? actividades.reduce((s, a) => s + Math.round(Number(a.horas) * 100), 0) / 100 : null,
      }),
    ]);

    browser = await abrirNavegador({
      headless: true,
      args: [
        '--no-sandbox',
        '--disable-setuid-sandbox',
      ],
    });

    const [pdfPlan, pdfCronograma] = await Promise.all([
      generarPdfDesdeHtml(browser, htmlPlan),
      generarPdfDesdeHtml(browser, htmlCronograma),
    ]);
    return await unirPdfs([pdfPlan, pdfCronograma, ...anexosPdf]);
  } finally {
    if (browser) {
      await browser.close();
    }
  }
};

module.exports = {
  generarPlanServicioSocialPdf,
};
