# Site DOART

- `index.html` – formulário de pedido de marcação (link da bio do Instagram).
- `obrigado.html` – página depois de enviar.
- `assets/` – estilo, logo e script (reduz as fotos antes de enviar).
- `consentimento/` – consentimento informado digital (cliente preenche e assina; gera PDF no próprio aparelho, não envia nada para servidores).
- `portfolio/` – reservado para o portfólio (fase 2).

Envio por email via FormSubmit (grátis, sem conta, anexos até 10 MB por pedido).
Antes de publicar: trocar `__EMAIL__` (no `action` do formulário) pelo email ou código do FormSubmit
e `__SITE_URL__` pelo endereço final do site. O primeiro envio pede confirmação por email.

## Consentimento
- Endereço depois de publicar: https://doartnunes.com/consentimento/.
- O PDF é gerado no aparelho (jsPDF em `assets/jspdf.umd.min.js`, v4.2.1) e aberto na folha de partilha do iPad/iPhone → "Guardar em Ficheiros".
- Guardar na pasta privada `DOART – Consentimentos/AAAA` (Google Drive da conta profissional). Apagar ao fim de 3 anos.
- Idade: abaixo de 16 anos não avança; 16–17 exige representante legal presente e assinatura dele.
- Envio direto para o Drive: `drive-script/` (Google Apps Script na conta profissional). Pôr o URL `/exec` em `ENVIO_URL` no `assets/consentimento.js`. Sem URL ou sem internet, usa a folha de partilha.
