// Consentimento DOART.
// Tudo acontece no próprio aparelho: o PDF é gerado aqui (jsPDF) e guardado/partilhado
// pelo próprio utilizador. Nada é enviado para servidores nem fica guardado no navegador.
(function () {
  'use strict';

  // Envio direto para o Google Drive do Duarte (Google Apps Script, ver LEIAME).
  // Vazio = não envia; usa só a folha de partilha do iPad.
  var ENVIO_URL = 'https://script.google.com/macros/s/AKfycbzKcX6dqO86CTd9pATOx7InpnpFzrL4Ds7WWw3lpn0kIfruur4ZpY1jA8n-YEg976Kb/exec';
  var ENVIO_CHAVE = 'b00481604e2c28b986aac4c1';

  var IDADE_MINIMA = 16;   // abaixo disto não avança
  var MAIORIDADE = 18;     // entre 16 e 17: exige representante legal presente

  var PERGUNTAS = [
    ['alergias', 'Alergias?', 'látex, metais (níquel), tintas, anestésicos, cremes, medicamentos'],
    ['medicacao', 'Tomas medicação?', 'em especial anticoagulantes, aspirina, isotretinoína (Roacutan), corticoides ou imunossupressores'],
    ['coagulacao', 'Problemas de coagulação ou hemofilia?', ''],
    ['diabetes', 'Diabetes?', ''],
    ['coracao', 'Doença cardíaca, tensão alta ou pacemaker?', ''],
    ['epilepsia', 'Epilepsia, convulsões ou desmaios?', ''],
    ['pele', 'Problemas de pele na zona a tatuar?', 'psoríase, eczema, sinais, feridas, queimadura solar'],
    ['queloides', 'Cicatrizas mal ou tens queloides?', ''],
    ['imunidade', 'Doença ou tratamento que baixe as defesas?', 'ex.: quimioterapia'],
    ['gravidez', 'Estás grávida ou a amamentar?', ''],
    ['alcool', 'Bebeste álcool ou consumiste drogas nas últimas 24 h?', '']
  ];

  var $ = function (id) { return document.getElementById(id); };
  var form = $('consent');
  var estado = $('estado');
  var ultimoPdf = null;

  function hojeISO() {
    var d = new Date();
    d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
    return d.toISOString().slice(0, 10);
  }
  function dataPT(iso) {
    if (!iso) return '';
    var p = iso.split('-');
    return p[2] + '/' + p[1] + '/' + p[0];
  }
  function idadeEm(nascISO, diaISO) {
    if (!nascISO) return null;
    var n = nascISO.split('-').map(Number), d = diaISO.split('-').map(Number);
    var idade = d[0] - n[0];
    if (d[1] < n[1] || (d[1] === n[1] && d[2] < n[2])) idade--;
    return idade;
  }
  function mostrar(msg, erro) {
    estado.textContent = msg || '';
    estado.className = 'estado' + (erro ? ' erro' : '');
  }

  // ---------- Perguntas de saúde ----------
  var caixa = $('saude');
  PERGUNTAS.forEach(function (p) {
    var div = document.createElement('div');
    div.className = 'pergunta';
    div.dataset.id = p[0];
    div.innerHTML =
      '<div class="q">' + p[1] + (p[2] ? '<small>' + p[2] + '</small>' : '') + '</div>' +
      '<div class="simnao">' +
      '<label><input type="radio" name="s_' + p[0] + '" value="Não"> Não</label>' +
      '<label><input type="radio" name="s_' + p[0] + '" value="Sim"> Sim</label>' +
      '</div>' +
      '<input type="text" class="detalhe" placeholder="Qual / pormenor" hidden>';
    caixa.appendChild(div);
    div.addEventListener('change', function (e) {
      if (e.target.type !== 'radio') return;
      var sim = div.querySelector('input[value="Sim"]').checked;
      var det = div.querySelector('.detalhe');
      det.hidden = !sim;
      if (sim) det.focus();
      div.classList.remove('falta');
    });
  });

  // ---------- Datas e menores ----------
  $('dataSessao').value = hojeISO();
  $('dataHoje').textContent = 'Data: ' + dataPT(hojeISO());

  function atualizarMenor() {
    var idade = idadeEm($('nascimento').value, $('dataSessao').value || hojeISO());
    var menor = idade !== null && idade < MAIORIDADE;
    var mostrarAgora = menor && $('assRespBloco').hidden;
    $('blocoMenor').hidden = !menor;
    $('assRespBloco').hidden = !menor;
    if (mostrarAgora) pads.assResp.ajustar();
    return idade;
  }
  ['input', 'change', 'blur'].forEach(function (t) {
    $('nascimento').addEventListener(t, atualizarMenor);
    $('dataSessao').addEventListener(t, atualizarMenor);
  });

  // ---------- Assinaturas ----------
  function Pad(canvas) {
    var ctx = canvas.getContext('2d');
    var desenhou = false, ativo = false, ultimo = null;
    var self = this;
    this.ajustar = function () {
      var r = canvas.getBoundingClientRect();
      if (!r.width) return;
      var dpr = window.devicePixelRatio || 1;
      var w = Math.round(r.width * dpr), h = Math.round(r.height * dpr);
      if (w === canvas.width && h === canvas.height) return;
      // Mantém o que já foi assinado (ex.: ao rodar o iPad).
      var copia = null;
      if (desenhou) {
        copia = document.createElement('canvas');
        copia.width = canvas.width; copia.height = canvas.height;
        copia.getContext('2d').drawImage(canvas, 0, 0);
      }
      canvas.width = w; canvas.height = h;
      if (copia) ctx.drawImage(copia, 0, 0, w, h);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.lineWidth = 2.4; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.strokeStyle = '#111';
    };
    this.limpar = function () { ctx.clearRect(0, 0, canvas.width, canvas.height); desenhou = false; };
    this.vazio = function () { return !desenhou; };
    this.imagem = function () { return canvas.toDataURL('image/png'); };
    this.proporcao = function () { return canvas.height / canvas.width; };
    function pos(e) { var r = canvas.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; }
    canvas.addEventListener('pointerdown', function (e) {
      ativo = true; ultimo = pos(e); canvas.setPointerCapture(e.pointerId);
      ctx.beginPath(); ctx.arc(ultimo.x, ultimo.y, 1.1, 0, Math.PI * 2); ctx.fillStyle = '#111'; ctx.fill();
      desenhou = true; canvas.parentNode.classList.remove('falta'); e.preventDefault();
    });
    canvas.addEventListener('pointermove', function (e) {
      if (!ativo) return;
      var p = pos(e);
      ctx.beginPath(); ctx.moveTo(ultimo.x, ultimo.y); ctx.lineTo(p.x, p.y); ctx.stroke();
      ultimo = p; e.preventDefault();
    });
    ['pointerup', 'pointercancel', 'pointerleave'].forEach(function (t) {
      canvas.addEventListener(t, function () { ativo = false; });
    });
    self.ajustar();
  }
  var pads = { assCliente: new Pad($('assCliente')), assResp: new Pad($('assResp')) };
  document.querySelectorAll('[data-limpar]').forEach(function (b) {
    b.addEventListener('click', function () { pads[b.dataset.limpar].limpar(); });
  });
  window.addEventListener('resize', function () {
    pads.assCliente.ajustar(); pads.assResp.ajustar();
  });

  // ---------- Logo para o PDF ----------
  var logoData = null;
  (function () {
    var img = new Image();
    img.onload = function () {
      var c = document.createElement('canvas');
      c.width = img.naturalWidth; c.height = img.naturalHeight;
      c.getContext('2d').drawImage(img, 0, 0);
      try { logoData = { src: c.toDataURL('image/png'), r: c.height / c.width }; } catch (e) { /* segue sem logo */ }
    };
    img.src = '../assets/logo.png';
  })();

  // Tira o vermelho assim que a pessoa corrige o campo.
  ['input', 'change'].forEach(function (t) {
    form.addEventListener(t, function (e) {
      var el = e.target;
      el.classList.remove('falta');
      if (el.parentNode) el.parentNode.classList.remove('falta');
      var grupo = el.closest('.opcoes, .pergunta');
      if (grupo) grupo.classList.remove('falta');
    });
  });

  // ---------- Validação ----------
  function valor(id) { return ($(id).value || '').trim(); }
  function radio(nome) { var r = form.querySelector('input[name="' + nome + '"]:checked'); return r ? r.value : ''; }

  function validar() {
    var erros = [];
    form.querySelectorAll('.falta').forEach(function (el) { el.classList.remove('falta'); });
    ['nome', 'nascimento', 'telemovel', 'descricao', 'zona', 'dataSessao'].forEach(function (id) {
      if (!valor(id)) { $(id).classList.add('falta'); erros.push(id); }
    });
    var idade = atualizarMenor();
    if (idade !== null && idade < IDADE_MINIMA) {
      return { bloqueio: 'Não fazemos tatuagens a menores de ' + IDADE_MINIMA + ' anos.' };
    }
    if (idade !== null && idade < MAIORIDADE) {
      ['respNome', 'respRelacao'].forEach(function (id) {
        if (!valor(id)) { $(id).classList.add('falta'); erros.push(id); }
      });
      if (pads.assResp.vazio()) { $('assResp').parentNode.classList.add('falta'); erros.push('assResp'); }
    }
    caixa.querySelectorAll('.pergunta').forEach(function (div) {
      var r = radio('s_' + div.dataset.id);
      if (!r) { div.classList.add('falta'); erros.push(div.dataset.id); }
      else if (r === 'Sim' && !div.querySelector('.detalhe').value.trim()) {
        div.querySelector('.detalhe').classList.add('falta'); erros.push(div.dataset.id);
      }
    });
    if (!radio('fotos')) { form.querySelector('.opcoes').classList.add('falta'); erros.push('fotos'); }
    form.querySelectorAll('.obrig').forEach(function (c) {
      if (!c.checked) { c.parentNode.classList.add('falta'); erros.push('decl'); }
    });
    if (pads.assCliente.vazio()) { $('assCliente').parentNode.classList.add('falta'); erros.push('ass'); }
    return { erros: erros, idade: idade };
  }

  // ---------- PDF ----------
  function gerarPdf(idade) {
    var jsPDF = window.jspdf.jsPDF;
    var doc = new jsPDF({ unit: 'mm', format: 'a4' });
    var M = 16, W = 210 - 2 * M, y = M;

    function quebra(alt) { if (y + alt > 297 - M) { doc.addPage(); y = M; } }
    function texto(t, opt) {
      opt = opt || {};
      doc.setFont('helvetica', opt.bold ? 'bold' : 'normal');
      doc.setFontSize(opt.size || 10);
      var linhas = doc.splitTextToSize(String(t), opt.w || W);
      var alt = linhas.length * (opt.size || 10) * 0.42;
      quebra(alt);
      doc.text(linhas, opt.x || M, y + (opt.size || 10) * 0.35);
      y += alt + (opt.gap === undefined ? 1.5 : opt.gap);
    }
    function titulo(t, espaco) { y += 3; quebra(espaco || 14); doc.setDrawColor(200); doc.line(M, y, M + W, y); y += 3; texto(t, { bold: true, size: 11.5 }); }
    function par(rotulo, v) { texto(rotulo + ': ' + (v || '—'), { gap: 0.8 }); }

    // Cabeçalho
    if (logoData) { doc.addImage(logoData.src, 'PNG', M, y, 16, 16 * logoData.r, 'logo', 'FAST'); }
    doc.setFont('helvetica', 'bold'); doc.setFontSize(18); doc.text('DOART', M + 21, y + 7);
    doc.setFont('helvetica', 'normal'); doc.setFontSize(9.5);
    doc.text('Duarte Nunes · Tatuagem · Coimbra & Lisboa · doartnunes.business@gmail.com', M + 21, y + 12.5);
    y += 22;
    texto('Declaração de consentimento informado para tatuagem', { bold: true, size: 14, gap: 2 });

    titulo('1. Cliente');
    par('Nome', valor('nome'));
    par('Data de nascimento', dataPT(valor('nascimento')) + (idade !== null ? '  (' + idade + ' anos)' : ''));
    par('Telemóvel', valor('telemovel'));
    par('Email', valor('email'));
    if (idade !== null && idade < MAIORIDADE) {
      par('Representante legal', valor('respNome') + ' (' + valor('respRelacao') + ')');
    }

    titulo('2. Tatuagem');
    par('Desenho', valor('descricao'));
    par('Zona do corpo', valor('zona'));
    par('Data da sessão', dataPT(valor('dataSessao')));
    par('Local', radio('cidade'));

    titulo('3. Questionário de saúde');
    caixa.querySelectorAll('.pergunta').forEach(function (div, i) {
      var r = radio('s_' + div.dataset.id);
      var det = div.querySelector('.detalhe').value.trim();
      texto(PERGUNTAS[i][1] + '  ' + r + (r === 'Sim' && det ? ' — ' + det : ''), { gap: 0.6 });
    });
    if (valor('saudeOutra')) par('Outras informações', valor('saudeOutra'));

    titulo('4. Fotografias');
    par('Autorização', radio('fotos'));
    if (valor('insta')) par('Instagram', valor('insta'));

    titulo('5. Declarações do cliente');
    form.querySelectorAll('.obrig').forEach(function (c) { texto('[x] ' + c.value, { gap: 0.8 }); });
    texto('Fui informado/a de que a tatuagem é permanente; dos riscos (dor, inchaço, infeção, reação alérgica, cicatrização irregular) e dos cuidados a ter nas 2 a 3 semanas seguintes. Posso retirar a autorização das fotografias a qualquer momento.', { size: 9, gap: 1 });
    texto('Dados pessoais: responsável Duarte Nunes (DOART). Finalidade: segurança da sessão e prova do consentimento. Base legal: consentimento explícito (RGPD art. 6.º, n.º 1, a) e art. 9.º, n.º 2, a)). Conservação: 3 anos após a sessão. Direitos de acesso, retificação, apagamento e queixa à CNPD.', { size: 9 });

    titulo('6. Assinaturas', 50);
    function assinatura(rotulo, pad) {
      var w = 70, h = Math.min(30, w * pad.proporcao());
      quebra(h + 12);
      doc.addImage(pad.imagem(), 'PNG', M, y, w, h, undefined, 'FAST');
      y += h + 1;
      doc.setDrawColor(120); doc.line(M, y, M + w, y); y += 4;
      texto(rotulo, { size: 9 });
    }
    assinatura('Cliente: ' + valor('nome') + ' · ' + dataPT(hojeISO()), pads.assCliente);
    if (idade !== null && idade < MAIORIDADE) assinatura('Representante legal: ' + valor('respNome'), pads.assResp);

    titulo('Artista');
    texto(($('docVerificado').checked ? '[x]' : '[ ]') + ' Documento de identificação verificado; idade confere.', { gap: 0.8 });
    if (valor('notasArtista')) par('Notas', valor('notasArtista'));

    var carimbo = new Date();
    var n = doc.getNumberOfPages();
    for (var i = 1; i <= n; i++) {
      doc.setPage(i); doc.setFont('helvetica', 'normal'); doc.setFontSize(8); doc.setTextColor(120);
      doc.text('DOART · Consentimento gerado a ' + carimbo.toLocaleString('pt-PT') + ' · página ' + i + '/' + n, M, 297 - 8);
    }

    var nomeFicheiro = 'Consentimento_' + valor('dataSessao') + '_' +
      valor('nome').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^A-Za-z0-9]+/g, '-').replace(/^-|-$/g, '') + '.pdf';
    return new File([doc.output('blob')], nomeFicheiro, { type: 'application/pdf' });
  }

  function entregar(ficheiro) {
    if (navigator.canShare && navigator.canShare({ files: [ficheiro] })) {
      return navigator.share({ files: [ficheiro], title: ficheiro.name }).catch(function (e) {
        if (e && e.name === 'AbortError') throw e;
        descarregar(ficheiro);
      });
    }
    descarregar(ficheiro);
    return Promise.resolve();
  }
  function descarregar(ficheiro) {
    var url = URL.createObjectURL(ficheiro);
    var a = document.createElement('a');
    a.href = url; a.download = ficheiro.name;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 60000);
  }

  form.addEventListener('submit', function (ev) {
    ev.preventDefault();
    var v = validar();
    if (v.bloqueio) { mostrar(v.bloqueio, true); return; }
    if (v.erros.length) {
      mostrar('Falta preencher o que está a vermelho.', true);
      var primeiro = form.querySelector('.falta');
      if (primeiro) primeiro.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }
    mostrar('A gerar o PDF…');
    try {
      ultimoPdf = gerarPdf(v.idade);
    } catch (e) {
      mostrar('Não foi possível gerar o PDF. Tenta outra vez.', true);
      return;
    }
    if (ENVIO_URL) {
      mostrar('A guardar na pasta do Drive…');
      $('guardar').disabled = true;
      enviarDrive(ultimoPdf).then(function () {
        terminar('Guardado na pasta do Drive ✔', false);
      }).catch(function () {
        terminar('Não foi possível guardar no Drive (sem internet?). Carrega em "Guardar o PDF" e escolhe Drive › DOART – Consentimentos.', true);
      });
      return;
    }
    entregar(ultimoPdf).then(function () {
      terminar('', false);
    }).catch(function () {
      mostrar('PDF não guardado. Carrega outra vez em "Assinar e guardar PDF" e escolhe "Guardar em Ficheiros".', true);
    });
  });

  function terminar(msg, erro) {
    mostrar('');
    $('guardar').disabled = false;
    form.hidden = true;
    $('feito').hidden = false;
    $('feitoMsg').textContent = msg;
    $('feitoMsg').className = 'ajuda' + (erro ? ' erro' : '');
    $('partilharOutraVez').textContent = erro ? 'Guardar o PDF' : 'Guardar o PDF outra vez';
    if (erro) $('partilharOutraVez').className = '';
    window.scrollTo(0, 0);
  }

  function enviarDrive(ficheiro) {
    return new Promise(function (resolve, reject) {
      var leitor = new FileReader();
      leitor.onerror = reject;
      leitor.onload = function () {
        var base64 = String(leitor.result).split(',')[1];
        var ctrl = window.AbortController ? new AbortController() : null;
        var tempo = setTimeout(function () { if (ctrl) ctrl.abort(); reject(new Error('tempo')); }, 25000);
        // text/plain evita o pedido prévio de CORS que o Apps Script não aceita.
        fetch(ENVIO_URL, {
          method: 'POST',
          headers: { 'Content-Type': 'text/plain;charset=utf-8' },
          body: JSON.stringify({ chave: ENVIO_CHAVE, nome: ficheiro.name, ano: valor('dataSessao').slice(0, 4), pdf: base64 }),
          signal: ctrl ? ctrl.signal : undefined
        }).then(function (r) { return r.json(); }).then(function (j) {
          clearTimeout(tempo);
          if (j && j.ok) resolve(j); else reject(new Error(j && j.erro));
        }).catch(function (e) { clearTimeout(tempo); reject(e); });
      };
      leitor.readAsDataURL(ficheiro);
    });
  }

  $('partilharOutraVez').addEventListener('click', function () { if (ultimoPdf) entregar(ultimoPdf).catch(function () {}); });
  $('novo').addEventListener('click', function () {
    // Limpa tudo: não fica nenhum dado do cliente anterior no aparelho.
    ultimoPdf = null;
    window.location.replace(window.location.pathname);
  });
})();
