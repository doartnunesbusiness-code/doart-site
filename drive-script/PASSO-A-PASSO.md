# Ligar o consentimento à pasta do Drive (uma vez só, ~5 min)

1. Abre **script.google.com** com a conta **doartnunes.business@gmail.com** e carrega em **Novo projeto**.
2. Muda o nome (em cima, "Projeto sem título") para **DOART Consentimentos**.
3. Apaga o código que lá está e cola o conteúdo de `Codigo.gs`. Carrega no ícone da disquete (Guardar).
4. **Implementar** (canto superior direito) → **Nova implementação**.
5. Na roda dentada ao lado de "Selecionar tipo", escolhe **Aplicação Web**.
   - Descrição: Consentimentos
   - Executar como: **Eu (doartnunes.business@gmail.com)**
   - Quem tem acesso: **Qualquer pessoa**
6. **Implementar** → **Autorizar acesso** → escolhe a tua conta.
   - Aparece "A Google não validou esta app": é normal, porque o script é teu. Carrega em **Avançadas** → **Aceder a DOART Consentimentos (não seguro)** → **Permitir**.
7. Copia o **URL da aplicação Web** (termina em `/exec`) e manda-mo no chat.

Se no futuro mudares o código: Implementar → Gerir implementações → lápis → Versão: Nova versão. Assim o URL continua o mesmo.
