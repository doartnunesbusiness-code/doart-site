// DOART – guarda os consentimentos (PDF) na pasta do Google Drive.
// Cola isto em script.google.com (conta doartnunes.business) e implementa como Aplicação Web.

const PASTA_ID = '1DOUgXWYhmhgLa1q7h9sO8sPQabE3ctBD'; // DOART – Consentimentos
const CHAVE = 'b00481604e2c28b986aac4c1';
const MAX_BYTES = 8 * 1024 * 1024;

function doPost(e) {
  try {
    const d = JSON.parse(e.postData.contents);
    if (d.chave !== CHAVE) return resposta({ ok: false, erro: 'chave' });

    const bytes = Utilities.base64Decode(d.pdf);
    if (bytes.length > MAX_BYTES) return resposta({ ok: false, erro: 'grande' });
    const inicio = String.fromCharCode(bytes[0], bytes[1], bytes[2], bytes[3]);
    if (inicio !== '%PDF') return resposta({ ok: false, erro: 'nao-pdf' });

    // Subpasta do ano (cria sozinha em janeiro).
    const ano = /^\d{4}$/.test(d.ano) ? d.ano : String(new Date().getFullYear());
    const raiz = DriveApp.getFolderById(PASTA_ID);
    const it = raiz.getFoldersByName(ano);
    const pasta = it.hasNext() ? it.next() : raiz.createFolder(ano);

    let nome = String(d.nome || 'Consentimento.pdf').replace(/[^A-Za-z0-9._-]/g, '_').slice(0, 120);
    if (!/\.pdf$/i.test(nome)) nome += '.pdf';

    const f = pasta.createFile(Utilities.newBlob(bytes, 'application/pdf', nome));
    return resposta({ ok: true, id: f.getId() });
  } catch (err) {
    return resposta({ ok: false, erro: String(err) });
  }
}

function doGet() {
  return resposta({ ok: true, servico: 'DOART consentimentos' });
}

function resposta(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
