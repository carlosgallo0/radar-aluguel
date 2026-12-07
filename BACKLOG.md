# Backlog — ideias para o Radar Aluguel

Em ordem do mais simples ao mais difícil de implementar.

1. ✅ **Bairros Luxemburgo, Gutierrez, Santa Lúcia, São Bento** — já vêm nos dados e têm contorno; começam em "Fora" nas Preferências.
   ✅ Contornos de Caiçaras, Colégio Batista, Comiteco, Mangabeiras, Nova Suíça, Padre Eustáquio e Sagrada Família acrescentados: os 44 bairros com anúncios têm contorno.
2. ✅ **Margem/header no topo** — cabeçalho "Radar de Aluguel" acima do mapa e das outras telas.
3. ✅ **Dica ao passar o mouse na bolinha** — primeira foto, custo por mês, diferença para parecidos, quartos/área e bairro. Só com mouse; no toque, o clique abre a ficha.
4. ↩️ **Preferências com caixas e arrastar** — substituído no PR 3 por três botões por bairro e escolha pelo mapa.
5. ✅ **Vilas e ocupações no mapa (cinza alaranjado listrado)** — `ocupacoes.geojson` com 336 áreas dos dados abertos da PBH (192 vilas e favelas, 26 conjuntos habitacionais, 118 ocupações e loteamentos irregulares). Legenda "Vila ou ocupação".
6. ✅ **Achados × novos** — "Novos" saiu das categorias (Boas / Achados / Todos) e virou um recorte à parte: botão "Só novos" sobre qualquer categoria, selo "Novo" no cartão e anel azul na bolinha do mapa (a cor da bolinha fica só para achado × outros).
7. ⏳ **Mais volume de anúncios** — em andamento: VivaReal e sites de imobiliárias entraram; hoje (07/12) 1.500 imóveis no site. A coleta não fica neste repositório nem no Supabase (só o resultado chega em `alugar_dados`). Hoje: 1.207 anúncios em 44 bairros, mas o padrão das Preferências deixa a maioria dos bairros em "Fora" e o orçamento em R$ 4.500, então o radar mostra bem menos.

Ideia em aberto: barra de valor mínimo e máximo.

## Segunda lista (do mais simples ao mais difícil)

1. ✅ **Ponto da casa atual em roxo.**
2. ✅ **Dica com a soma dos custos e o endereço**: logo abaixo do total, menor e entre parênteses, "(aluguel 5.600 + cond. 770 + IPTU 733)". Depois vêm a comparação com parecidos e o resumo do imóvel. Por último, o endereço com o pino vermelho, ou só o bairro quando o anúncio não traz a rua.
3. ✅ **Explicar "Quero muito" × "Pode ser"**: os dois aparecem no radar. Na ordem "Melhor para mim", "Pode ser" conta como 6 minutos a mais de caminhada. No mapa, só os bairros de "Quero muito" ficam destacados. O texto das Preferências agora explica isso.
4. ✅ **Bairro do anúncio × posição no mapa**: em ~210 de ~1.100 anúncios com contorno, a coordenada cai fora do bairro que o anúncio declara (91 a mais de 300 m). Exemplo: Netimóveis 638591 diz Lourdes, sem rua, e a coordenada cai no Santo Antônio. A dica e a ficha agora avisam. A correção de verdade fica na coleta, por exemplo usando o bairro pelas coordenadas quando há rua e número.
5. ✅ **Duplo clique abre o anúncio no portal**, no cartão e na bolinha do mapa.
6. ✅ **Botão direito abre um menu** (cartão e bolinha): favoritos, quero visitar, não quero, abrir anúncio e ver detalhes.
7. ✅ **Ordem dos bairros nas Preferências**: Quero muito, depois Pode ser, depois Fora (alfabética dentro de cada nível). Ao mudar um nível a linha fica no lugar; a lista se reordena ao reabrir a tela ou recarregar.

## Depois

1. **Volume diário por fonte e por bairro**: guardar, a cada publicação em `alugar_dados`, quantos imóveis vieram de cada fonte (Netimóveis, QuintoAndar, VivaReal, imobiliárias) e de cada bairro. Uma queda brusca numa fonte (por exemplo VivaReal de 300 para 0) mostra que ela parou de funcionar ou foi bloqueada. A prévia (`python -m radar alugar --previa`, no radar principal) já calcula esses números; falta guardar a série e avisar.
2. **Importante: bairro errado.** Em cerca de 210 anúncios a coordenada cai fora do bairro declarado. Corrigir na coleta, usando o bairro pela coordenada quando houver rua e número (ver item 4 da segunda lista, que hoje só avisa na dica e na ficha).
