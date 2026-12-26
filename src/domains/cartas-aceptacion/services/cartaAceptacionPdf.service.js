const fs = require('fs');
const { validarImagenes } = require('../../documentos/validaciones');
const path = require('path');
const Handlebars = require('handlebars');
const QRCode = require('qrcode');

const templatePath = path.join(
  __dirname,
  '../../../templates/trabajo-social/carta-aceptacion.hbs'
);

const backendRoot = path.join(__dirname, '../../../..');

const logoPrincipalPath = path.join(
  backendRoot,
  'images',
  'logoudh.png'
);

const logoAlternativoPath = path.join(
  backendRoot,
  'images',
  'logonuevo.png'
);

function getMimeType(filePath) {
  const extension = path.extname(filePath).toLowerCase();

  const mimeTypes = {
    '.png': 'image/png',
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.webp': 'image/webp',
    '.gif': 'image/gif',
  };

  return mimeTypes[extension] || 'application/octet-stream';
}

function archivoADataUri(filePath) {
  if (!fs.existsSync(filePath)) {
    throw new Error(`Archivo no encontrado: ${filePath}`);
  }

  const buffer = fs.readFileSync(filePath);
  const mimeType = getMimeType(filePath);

  return `data:${mimeType};base64,${buffer.toString('base64')}`;
}

function obtenerLogoDataUri() {
  if (fs.existsSync(logoPrincipalPath)) {
    return archivoADataUri(logoPrincipalPath);
  }

  if (fs.existsSync(logoAlternativoPath)) {
    return archivoADataUri(logoAlternativoPath);
  }

  throw new Error(
    'No se encontró el logo institucional en la carpeta images'
  );
}

function formatearFechaExtendida(fecha = new Date()) {
  return new Intl.DateTimeFormat('es-PE', {
    timeZone: 'America/Lima',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(fecha);
}

async function generarQrDataUri(url) {
  if (!url) {
    throw new Error(
      'La URL de verificación es obligatoria'
    );
  }

  return QRCode.toDataURL(url, {
    width: 120,
    margin: 1,
    errorCorrectionLevel: 'M',
  });
}

async function renderTemplate(templateData) {
  const templateSource = await fs.promises.readFile(
    templatePath,
    'utf8'
  );

  const template = Handlebars.compile(templateSource);

  return template(templateData);
}

async function generarPdfDesdeHtml(html, browser) {
  const page = await browser.newPage();
  try {

    await page.setContent(html, {
      waitUntil: 'networkidle0',
    });

    await validarImagenes(page);
    const pdf = await page.pdf({
      format: 'A4',
      printBackground: true,
      preferCSSPageSize: true,
      margin: {
        top: '0',
        right: '0',
        bottom: '0',
        left: '0',
      },
    });

    return Buffer.from(pdf);
  } finally {
    await page.close();
  }
}

async function generarCartaAceptacionPdf({
  nombreFacultad,
  nombrePrograma,
  nombreEstudiante,
  nombreDocente,
  firmaDataUri,
  urlVerificacion,
  browser,
  fecha = new Date(),
}) {
  if (!nombreEstudiante) {
    throw new Error(
      'El nombre del estudiante es obligatorio'
    );
  }

  if (!nombreDocente) {
    throw new Error(
      'El nombre del docente es obligatorio'
    );
  }

  if (!nombreFacultad) {
    throw new Error(
      'La facultad es obligatoria'
    );
  }

  if (!nombrePrograma) {
    throw new Error(
      'El programa académico es obligatorio'
    );
  }

  const [
    qrDataUri,
    logoDataUri,
  ] = await Promise.all([
    generarQrDataUri(urlVerificacion),
    Promise.resolve(obtenerLogoDataUri()),
  ]);

  const html = await renderTemplate({
    logoDataUri,
    firmaDataUri,
    qrDataUri,
    nombreFacultad,
    nombrePrograma,
    nombreEstudiante,
    nombreDocente,
    fechaExtendida: formatearFechaExtendida(fecha),
    urlVerificacion,
  });

  return generarPdfDesdeHtml(html, browser);
}

module.exports = {
  generarCartaAceptacionPdf,
};