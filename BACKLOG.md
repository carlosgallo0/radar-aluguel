# Backlog — ideias para o Radar Aluguel

Em ordem do mais simples ao mais difícil de implementar.

1. ✅ **Bairros Luxemburgo, Gutierrez, Santa Lúcia, São Bento** — já vêm nos dados e têm contorno; começam em "Fora" nas Preferências.
   Bairros com anúncios mas sem contorno em `bairros.geojson`: Caiçaras, Colégio Batista, Comiteco, Mangabeiras, Nova Suíça, Padre Eustáquio, Sagrada Família.
2. ✅ **Margem/header no topo** — cabeçalho "Radar de Aluguel" acima do mapa e das outras telas.
3. ✅ **Dica ao passar o mouse na bolinha** — primeira foto, custo por mês, diferença para parecidos, quartos/área e bairro. Só com mouse; no toque, o clique abre a ficha.
4. ✅ **Preferências com caixas e arrastar** — "Quero muito / Pode ser / Fora" viraram caixas; arraste com o mouse ou, no celular, segure e arraste. Um toque continua mudando de caixa.
5. 🟡 **Ocupações no mapa (cinza alaranjado listrado)** — a camada está pronta e aparece sozinha (com item na legenda) quando existir `ocupacoes.geojson` na raiz do repositório. Falta só o arquivo da prefeitura, em GeoJSON (WGS84, lon/lat).
6. ✅ **Achados × novos** — "Novos" saiu das categorias (Boas / Achados / Todos) e virou um recorte à parte: botão "Só novos" sobre qualquer categoria, selo "Novo" no cartão e anel azul na bolinha do mapa (a cor da bolinha fica só para achado × outros).
7. ⏳ **Mais volume de anúncios** — em análise em outra conversa. — a coleta não fica neste repositório nem no Supabase (só o resultado chega em `alugar_dados`). Hoje: 1.207 anúncios em 44 bairros, mas o padrão das Preferências deixa a maioria dos bairros em "Fora" e o orçamento em R$ 4.500, então o radar mostra bem menos.

Ideia em aberto: barra de valor mínimo e máximo.
