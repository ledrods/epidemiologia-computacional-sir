# Chikungunya em Recife: do SIR ao modelo com vetor

Trabalho da disciplina Elementos de Epidemiologia Computacional, BSI UFRPE. Começou como a atividade do
Módulo I, uma simulação do modelo SIR clássico para a introdução do vírus chikungunya em Recife, virou uma
proposta de projeto de pesquisa com um modelo SEIR-SEI, que tem períodos de latência no humano e no
mosquito e o *Aedes aegypti* como população explícita, e terminou no artigo
**"O que os modelos SIR e SEIR-SEI explicam das ondas de chikungunya em Recife"**, em `artigo/`. Tudo é
implementado em R com `deSolve`, seguindo a estrutura dos cadernos do curso.

## Linha do tempo da pesquisa

| Data | Etapa | O que foi feito | Onde está |
| --- | --- | --- | --- |
| 10/09/2026 | Módulo I | SIR clássico para Recife, dez cenários de taxas, controle vetorial e mini paper | tag `modulo-1`, `paper/` |
| 21/10/2026 | Proposta de projeto | Dados do portal da Prefeitura, crescimento observado, modelo SEIR-SEI e comparação com a onda de 2021 | `proposta/`, `notebooks/02_dados_e_modelo_vetorial.ipynb` |
| 10/11 a 12/11/2026 | Revisão da proposta | Revisão de estilo, grau de certeza das afirmações e conferência das referências | `proposta/` |
| 14/12/2026 | Artigo final | Proposta reorganizada em artigo no template SBC, com no máximo 10 páginas | `artigo/` |
| 17/12/2026 | Workshop | Apresentação de 15 minutos, com uma animação dia a dia do SIR e do SEIR-SEI | `apresentacao/` |

### Introdução

Recife teve duas epidemias de chikungunya, uma em 2015 e 2016, com 9.989 casos prováveis, e outra em 2021,
com 16.014. Um inquérito sorológico de 2018 e 2019 encontrou anticorpos em 35,7% dos moradores de 5 a 65
anos (Braga et al., 2023). A pergunta do trabalho é o que um modelo compartimental homogêneo consegue
explicar dessas ondas e onde ele falha.

### Desenvolvimento

1. **SIR de partida.** Com o R0 de 3,4 da literatura (Haider et al., 2020), o SIR prevê 96% de infectados e
   o pico em 38 dias, contra 35,7% no inquérito e de seis a sete meses observados até o pico.
2. **Dados.** As notificações do portal de dados abertos viram séries de casos prováveis por semana, ano e
   distrito sanitário, conferidas contra os números divulgados pela Prefeitura em 2021.
3. **SEIR-SEI.** O modelo com latência no humano e no mosquito e o vetor explícito tem os números de
   reprodução e a taxa de crescimento conferidos contra as expressões analíticas.
4. **Comparação.** Os dois modelos são postos diante de nove pontos observados em Recife
   (`results/modelo_contra_dados.csv`).

### Conclusão

Com parâmetros fixos e mistura homogênea, nem o SIR nem o SEIR-SEI reproduzem ao mesmo tempo o ritmo e o
tamanho da primeira onda. O mosquito e a latência aproximam o tempo até o pico (271 dias no SEIR-SEI, contra
38 no SIR e pelo menos 217 observados), mas não o tamanho: ajustado ao crescimento observado, o SEIR-SEI
chega a 67,6% de infectados, quase o dobro dos 35,7% do inquérito. As divergências apontam a sazonalidade do
vetor, a heterogeneidade entre grupos e a fração de notificação como os componentes que faltam, que ficam
como trabalhos futuros.

## Resultados principais

| Grandeza | SIR | SEIR-SEI |
| --- | --- | --- |
| Número de reprodução de humano para humano | 3,4 | 3,4 |
| Crescimento inicial | 0,40 por dia | 0,053 por dia |
| Dia do pico | 38 | 271 |
| Infectados no pico | 515.090 | 115.189 |
| Taxa de ataque final | 96,2 por cento | 94,9 por cento |

Diante dos dados de Recife:

- Os casos prováveis da primeira onda cresceram 0,021 por dia entre setembro de 2015 e janeiro de 2016,
  com pico na semana de 14 de fevereiro de 2016. Para crescer nesse ritmo, o SIR precisaria de R0 = 1,12 e
  o SEIR-SEI de 1,71.
- O inquérito de 35,7 por cento corresponde a R0 = 1,24 sob mistura homogênea.
- A onda de 2021 cresceu 0,046 por dia, 2,2 vezes mais rápido que a primeira, no início da estação
  chuvosa. Lida pelo SEIR-SEI, com no máximo 64,3 por cento de suscetíveis, ela exige R0 de pelo menos
  4,56. A razão entre os casos de 2021 e os da primeira onda variou de 0,72 a 2,57 entre os seis distritos
  sanitários identificados, contra 1,6 na cidade.
- Comparados com nove pontos observados, o SIR diverge em seis e o SEIR-SEI em cinco.
- O SIR revisado cobre os três regimes de taxas (β > γ, β = γ, γ > β), confere cada resultado com a
  teoria, mede a eficácia crítica do controle vetorial (70,6 por cento) e o efeito da data de início.

## Como o repositório funciona

```mermaid
flowchart LR
    P["Portal de dados abertos<br/>da Prefeitura do Recife"] -->|scripts/baixar_dados.R| RAW["data/raw/<br/>registros individuais<br/>(fora do git)"]
    RAW -->|R/dados.R| PROC["data/processed/<br/>casos por semana,<br/>ano e distrito"]
    CFG["R/config.R<br/>população, parâmetros,<br/>sorologia"] --> MOD
    PROC --> MOD["R/sir_model.R<br/>R/seir_sei_model.R<br/>R/solver.R"]
    MOD --> MET["R/metrics.R<br/>R/scenarios.R<br/>conferência analítica"]
    MET -->|scripts/render_figures.R| OUT["figures/<br/>results/"]
    OUT --> NB["notebooks/"]
    OUT --> PROP["proposta/<br/>template BSI"]
    OUT --> ART["artigo/<br/>template SBC"]
```

O `render_figures.R` é o centro: ele roda os modelos, confere cada número contra a teoria, para a execução
se algum valor divergir e grava as figuras e as tabelas que os notebooks, a proposta e o artigo usam.

## Como reproduzir

```bash
Rscript scripts/setup.R            # instala deSolve, reshape2, ggplot2, scales, patchwork e jsonlite
Rscript scripts/baixar_dados.R     # baixa as notificações do portal de Recife e gera data/processed/
Rscript scripts/render_figures.R   # gera figures/ e results/, conferindo tudo contra a teoria
bash scripts/build_proposta.sh     # compila proposta/main.pdf
bash scripts/montar_overleaf.sh    # copia para overleaf/ e overleaf.zip só o que o Overleaf precisa
```

O `overleaf.zip` sobe direto no Overleaf, em New Project e depois Upload Project. A pasta `overleaf/` tem o
mesmo conteúdo, para quem preferir arrastar os arquivos. As duas ficam fora do controle de versão e são
refeitas pelo script a cada mudança na proposta.

O build da proposta usa `pdflatex` e `bibtex` do PATH. Se eles não estiverem no PATH, a variável `MIKTEX`
pode apontar para a pasta `bin` da instalação, por exemplo `MIKTEX=/caminho/miktex/bin/x64 bash
scripts/build_proposta.sh`.

`data/processed/` já vem no repositório, então `render_figures.R` roda sem baixar nada. Os arquivos
brutos trazem endereço dos pacientes e ficam em `data/raw/`, fora do controle de versão. Só entram no
repositório contagens agregadas por semana, por ano e por distrito.

O `render_figures.R` confere a prevalência máxima, os suscetíveis no pico e o tamanho final do SIR, o total
de infectados abaixo do limiar, a equivalência das extensões quando desligadas, a conservação das
populações e a taxa de crescimento do SEIR-SEI contra o autovalor do Jacobiano. Também confere a série do
portal contra os números divulgados pela Prefeitura em 2021. Ele interrompe a execução se algum valor
divergir.

Para abrir os notebooks é preciso o kernel R do Jupyter:

```r
install.packages("IRkernel")
IRkernel::installspec()
```

## Estrutura

```
R/                    modelos, integração, métricas, cenários, dados e figuras
scripts/              instalação, download dos dados, renderização e build da proposta
notebooks/            os dois notebooks do estudo e os cadernos originais do curso
data/processed/       casos de chikungunya de Recife por semana, ano e distrito
figures/              figuras geradas
results/              tabelas geradas em CSV
proposta/             proposta de projeto no template BSI, em LaTeX, como registro
artigo/               artigo final no template SBC (entrega de 14/12/2026)
apresentacao/         slides do workshop de 17/12/2026 e os scripts que geram as três animações
prompts/              prompts de IA usados a partir de 10/12/2026
paper/                mini paper da entrega do Módulo I, mantido como registro
```

| Arquivo | Papel |
| --- | --- |
| `R/config.R` | População, parâmetros da doença e do vetor, sorologia e identidade visual |
| `R/sir_model.R` | SIR com a força de infecção injetada, controle vetorial e perda de imunidade opcionais |
| `R/seir_sei_model.R` | Modelo SEIR-SEI, números de reprodução e taxa de crescimento |
| `R/solver.R` | Fachada sobre `deSolve::ode` |
| `R/metrics.R` | Pico, tamanho final, R0 implícito, eficácia crítica e a tabela de validação |
| `R/scenarios.R` | Os dez cenários e as análises de controle, imunidade, crescimento e das duas ondas |
| `R/dados.R` | Leitura e agregação das notificações do portal |
| `R/plotting.R` | Tema, escalas, cores, assinatura e gravação das figuras |
| `R/figures.R` | Construção das dezenove figuras |

| Notebook | Conteúdo |
| --- | --- |
| `01_sir_chikungunya_recife.ipynb` | O SIR revisado, respondendo aos seis itens do enunciado e às anotações da professora |
| `02_dados_e_modelo_vetorial.ipynb` | Dados de Recife, taxa de crescimento, o modelo SEIR-SEI e a comparação com a onda de 2021 |

## Artigo

O artigo final está em `artigo/main.tex`, com as referências em `artigo/referencias.bib`. Ele segue o
template SBC indicado pela disciplina, que fornece `sbc-template.sty` e `sbc.bst`, e usa as figuras
`artigo/fig15_modelo_artigo.png` e `artigo/fig18_ondas_artigo.png`, recortes das figuras 15 e 18 de
`figures/` sem título e assinatura. Para compilar fora do Overleaf, copie `sbc-template.sty`, `caption2.sty` e
`sbc.bst` do template para `artigo/`.

## Uso de inteligência artificial

A disciplina exige que todo uso de IA seja identificado. O texto da proposta e do artigo foi escrito pelo
autor. Este trabalho usou o assistente de programação Claude Code, com os modelos de linguagem Claude Opus
5.5 e Claude Sonnet 5.5, da Anthropic, em três frentes:

- **Texto.** Apenas correção e organização do texto escrito pelo autor, e tradução do resumo para o inglês.
  A ferramenta não acrescentou conteúdo, argumentos nem resultados ao texto.
- **Código.** Escrita e revisão do código em R dos modelos, dos cenários, do tratamento dos dados e das
  figuras, e do script que confere os resultados contra as expressões analíticas.
- **Referências.** Busca de literatura e conferência das referências nas fontes primárias. Nessa
  conferência foi encontrada e corrigida uma citação errada da versão anterior, que atribuía o R0 de 3,4 a
  outros autores.

Os resultados numéricos vêm do código do repositório, revisado pelo autor, que os confere contra as
expressões analíticas sempre que as figuras são regeneradas. As decisões de modelagem, a escolha dos
parâmetros, a interpretação dos resultados e a redação são do autor, responsável por todo o conteúdo. Os
prompts usados a partir de 10/12/2026 estão em `prompts/PROMPTS.md`. A declaração formal está no artigo,
em `artigo/main.tex`.

## Entrega do Módulo I

A versão entregue no Módulo I, com o mini paper e o notebook originais, está preservada na tag
`modulo-1`. O `paper/mini_paper.pdf` continua no repositório como registro. O `.tex` aponta para nomes
de figuras que mudaram, então para recompilá-lo é preciso voltar à tag.

## Material de referência

Os quatro cadernos originais do curso, em `notebooks/curso/`, são material didático de terceiros mantido
aqui apenas como referência do padrão de código seguido neste trabalho.
