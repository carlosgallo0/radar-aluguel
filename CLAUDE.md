# Radar de Aluguel: instruções para o Claude

Site estático (sem build): `index.html`, `app.js`, `estilo.css`. Publicado pelo GitHub Pages a partir da `main`:
https://carlosgallo0.github.io/radar-aluguel/. Os dados vêm do Supabase pelas funções `alugar_*` (veja o README).

## Fluxo de trabalho: o Claude faz o merge sozinho

O dono do repositório não quer aprovar pull requests manualmente. Ao terminar cada entrega:

1. Teste no navegador, no celular (390 px) e no computador, e confira que não há erros no console.
2. Traga a `main` para a sua branch e resolva os conflitos, sem perder o que outras sessões já juntaram.
3. Abra o pull request para a `main` e **faça o merge você mesmo, sem pedir aprovação**:
   `gh api -X PUT repos/carlosgallo0/radar-aluguel/pulls/<número>/merge -f merge_method=merge`
4. Confirme que entrou na `main` e passe ao usuário o link do pull request e do site.

Regras:
- Não termine a sessão com pull request aberto. Se fizer novos commits numa branch depois do merge, abra outro pull request e faça o merge também.
- Se o merge falhar (conflito ou permissão negada), diga isso ao usuário com o link, em vez de deixar o pull request parado sem aviso.
- Nunca faça force push na `main` nem reescreva o histórico dela.
- Alterar dados ou a estrutura do Supabase (escrita, migrações, funções) continua precisando do ok explícito do usuário. Consultas de leitura podem ser feitas sem pedir.
