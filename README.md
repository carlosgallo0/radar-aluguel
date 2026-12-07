# Radar de Aluguel

Site estático para quem procura onde morar em Belo Horizonte. Sem build: `index.html`, `app.js` e `estilo.css`.

Este repositório não guarda dados de anúncios nem dados pessoais. Tudo vem do Supabase, pelas funções `alugar_*`, com o
código do link pessoal. A chave em `app.js` é a chave pública do projeto; as tabelas só abrem por essas funções.

`bairros.geojson`: contornos dos bairros, da base "Bairro Popular" dos dados abertos da PBH, convertidos para lon/lat e simplificados a cerca de 20 m. `nome` é escrito como nos anúncios (a PBH escreve "Nova Suissa"), e `lat`/`lon` dão o ponto do rótulo, um ponto interno do contorno. Todo bairro de `alugar_dados.dados.bairros` precisa de um contorno aqui.

`ocupacoes.geojson`: contornos de vilas e favelas, conjuntos habitacionais e ocupações e loteamentos irregulares (dados abertos da PBH/Urbel: "Vila e Favela" de 24/10/2024 e "Ocupação Loteamento Irregular" de 02/02/2026), convertidos de SIRGAS 2000 / UTM 23S para lon/lat. O mapa mostra essas áreas em cinza listrado; sem o arquivo, a camada some sozinha.
