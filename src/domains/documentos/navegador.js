const fs = require('node:fs');
const path = require('node:path');
const puppeteer = require('puppeteer');

// Respetar la configuración de despliegue y el navegador gestionado por Puppeteer.
function abrirNavegador(opciones) {
  if (!process.env.PUPPETEER_EXECUTABLE_PATH && process.platform === 'win32' &&
      !fs.existsSync(puppeteer.executablePath())) {
    const bases = [process.env.ProgramFiles, process.env['ProgramFiles(x86)']].filter(Boolean);
    for (const relativo of ['Google/Chrome/Application/chrome.exe', 'Microsoft/Edge/Application/msedge.exe']) {
      const executablePath = bases.map(base => path.join(base, relativo)).find(ruta => fs.existsSync(ruta));
      if (executablePath) return puppeteer.launch({ ...opciones, executablePath });
    }
  }
  return puppeteer.launch(opciones);
}

module.exports = { abrirNavegador };
