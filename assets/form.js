// Formulário de pedido de marcação DOART.
// As fotos são reduzidas no telemóvel (máx. 1600 px, JPEG) antes de enviar,
// para caberem no limite de 10 MB do FormSubmit e chegarem rápido ao email.
(function () {
  var MAX_FOTOS = 3;
  var MAX_LADO = 1280;
  var LIMITE_BYTES = 9.5 * 1024 * 1024;

  var form = document.getElementById('pedido');
  var picker = document.getElementById('referencia');
  var anexos = document.getElementById('anexos');
  var miniaturas = document.getElementById('miniaturas');
  var estado = document.getElementById('estado');
  var botao = document.getElementById('enviar');
  var aProcessar = false;

  function mostrar(msg, erro) {
    estado.textContent = msg || '';
    estado.className = 'estado' + (erro ? ' erro' : '');
  }

  function reduzir(ficheiro) {
    return new Promise(function (resolve) {
      var url = URL.createObjectURL(ficheiro);
      var img = new Image();
      img.onload = function () {
        var esc = Math.min(1, MAX_LADO / Math.max(img.width, img.height));
        var c = document.createElement('canvas');
        c.width = Math.round(img.width * esc);
        c.height = Math.round(img.height * esc);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        URL.revokeObjectURL(url);
        c.toBlob(function (blob) {
          if (!blob) return resolve(ficheiro);
          var nome = (ficheiro.name || 'referencia').replace(/\.[^.]+$/, '') + '.jpg';
          resolve(new File([blob], nome, { type: 'image/jpeg' }));
        }, 'image/jpeg', 0.75);
      };
      img.onerror = function () { URL.revokeObjectURL(url); resolve(ficheiro); };
      img.src = url;
    });
  }

  picker.addEventListener('change', function () {
    var lista = Array.prototype.slice.call(picker.files || []);
    anexos.innerHTML = '';
    miniaturas.innerHTML = '';
    if (!lista.length) return mostrar('');
    if (lista.length > MAX_FOTOS) {
      mostrar('Só seguem as primeiras ' + MAX_FOTOS + ' fotos.');
      lista = lista.slice(0, MAX_FOTOS);
    } else {
      mostrar('A preparar foto(s)…');
    }
    aProcessar = true;
    botao.disabled = true;

    Promise.all(lista.map(reduzir)).then(function (ficheiros) {
      var total = 0;
      ficheiros.forEach(function (f, i) {
        total += f.size;
        var input = document.createElement('input');
        input.type = 'file';
        input.name = 'referencia_' + (i + 1);
        try {
          var dt = new DataTransfer();
          dt.items.add(f);
          input.files = dt.files;
        } catch (e) { /* navegador antigo: segue sem foto */ }
        anexos.appendChild(input);

        var mini = document.createElement('img');
        mini.alt = 'Referência ' + (i + 1);
        mini.src = URL.createObjectURL(f);
        miniaturas.appendChild(mini);
      });
      aProcessar = false;
      botao.disabled = false;
      if (total > LIMITE_BYTES) {
        mostrar('As fotos são demasiado grandes. Escolhe menos ou mais pequenas.', true);
        anexos.innerHTML = '';
      } else if (estado.textContent === 'A preparar foto(s)…') {
        mostrar('');
      }
    });
  });

  // Link direto para responder ao cliente (Instagram ou WhatsApp) e assunto com nome e cidade.
  function linkResposta(contacto) {
    var c = (contacto || '').trim();
    var num = c.replace(/[\s().-]/g, '');
    if (/^(\+|00)?\d{9,15}$/.test(num)) {
      num = num.replace(/^\+|^00/, '');
      if (num.length === 9) num = '351' + num;
      return 'WhatsApp: https://wa.me/' + num;
    }
    var m = c.match(/(?:instagram\.com\/)?@?([A-Za-z0-9._]{1,30})\/?$/);
    if (m) return 'Instagram: https://www.instagram.com/' + m[1] + '/';
    return 'Ver o contacto abaixo';
  }

  form.addEventListener('submit', function (ev) {
    if (aProcessar) { ev.preventDefault(); return; }
    var nome = (form.elements['Nome'].value || '').trim();
    var cidade = (form.querySelector('input[name="Cidade"]:checked') || {}).value || '';
    document.getElementById('responder').value = linkResposta(form.elements['Contacto'].value);
    document.getElementById('assunto').value = 'Pedido DOART · ' + nome + (cidade ? ' · ' + cidade : '');
    botao.disabled = true;
    botao.textContent = 'A enviar…';
    try { sessionStorage.setItem('doart-enviado', '1'); } catch (e) {}
    mostrar('');
  });

  // Guarda o texto escrito no telemóvel da pessoa. Se o envio falhar (ex.: FormSubmit em baixo)
  // e ela voltar atrás, não perde o que escreveu. Apaga-se na página de obrigado.
  var CHAVE = 'doart-pedido';
  var campos = ['Nome', 'Contacto', 'Ideia', 'Zona do corpo', 'Tamanho aproximado (cm)', 'Disponibilidade'];
  function guardar() {
    var d = {};
    campos.forEach(function (n) { d[n] = form.elements[n].value; });
    var c = form.querySelector('input[name="Cidade"]:checked'); d.Cidade = c ? c.value : '';
    try { localStorage.setItem(CHAVE, JSON.stringify(d)); } catch (e) {}
  }
  try {
    var salvo = JSON.parse(localStorage.getItem(CHAVE) || 'null');
    if (salvo) {
      campos.forEach(function (n) { if (salvo[n] && !form.elements[n].value) form.elements[n].value = salvo[n]; });
      var r = form.querySelector('input[name="Cidade"][value="' + salvo.Cidade + '"]'); if (r) r.checked = true;
    }
  } catch (e) {}
  form.addEventListener('input', guardar);
  form.addEventListener('change', guardar);

  // Se a pessoa voltar atrás no navegador, reativa o botão.
  window.addEventListener('pageshow', function () {
    botao.disabled = false;
    botao.textContent = 'Enviar pedido';
    if (sessionStorage.getItem('doart-enviado')) {
      mostrar('Se o envio deu erro, os teus dados continuam aqui. Volta a juntar a foto e toca em Enviar, ou manda DM.', true);
    }
  });
})();
