const pptxgen = require("pptxgenjs");
const React = require("react");
const ReactDOMServer = require("react-dom/server");
const sharp = require("sharp");
const fa = require("react-icons/fa6");
const { applyTheme } = require(process.env.SKILL + "/scripts/apply_theme.js");

const HEX = {
  ink: "1F2937", navy: "1E2F52", paper: "FFFFFF", mist: "F4F6F9",
  blue: "2F5D8C", orange: "F2B544", red: "B5452F", ice: "E3EBF5", line: "DCE3EC", green: "2E8B57",
  gray: "4B5563", okTint: "E5F4E4", badTint: "FBEBEB", naTint: "F0EFEC",
};
const THEME = {
  name: "UFRPE Workshop",
  headFontFace: "Cambria",
  bodyFontFace: "Calibri",
  colors: {
    dk1: HEX.ink, lt1: HEX.paper, dk2: HEX.navy, lt2: HEX.mist,
    accent1: HEX.blue, accent2: HEX.orange, accent3: HEX.red, accent4: HEX.ice,
    accent5: HEX.line, accent6: HEX.green, hlink: HEX.blue, folHlink: HEX.gray,
  },
};

const SECOES = ["Introdução", "Referencial", "Metodologia", "Resultados", "Discussão", "Conclusão"];

async function icon(name, color) {
  const svg = ReactDOMServer.renderToStaticMarkup(React.createElement(fa[name], { color: "#" + color, size: 256 }));
  const buf = await sharp(Buffer.from(svg)).resize(256, 256).png().toBuffer();
  return "image/png;base64," + buf.toString("base64");
}

(async () => {
  const pres = new pptxgen();
  pres.layout = "LAYOUT_16x9";
  pres.author = "Leandro Cesar";
  pres.title = "O que os modelos SIR e SEIR-SEI explicam das ondas de chikungunya em Recife";
  pres.theme = { headFontFace: THEME.headFontFace, bodyFontFace: THEME.bodyFontFace };
  const C = pres.SchemeColor;

  // ---------- Layouts ----------
  pres.defineSlideMaster({
    title: "CAPA",
    background: { color: C.background1 },
    objects: [
      { image: { path: "logo.png", x: 1.55, y: 0.45, h: 0.95, w: 0.68 } },
      { text: { text: "Universidade Federal Rural de Pernambuco", options: { x: 2.4, y: 0.55, w: 6.5, h: 0.42, fontFace: "Cambria", bold: true, fontSize: 19, color: C.text2, margin: 0 } } },
      { text: { text: "Departamento de Estatística e Informática · Bacharelado em Sistemas de Informação", options: { x: 2.4, y: 0.97, w: 6.5, h: 0.3, fontSize: 10.5, color: C.text1, margin: 0 } } },
    ],
    slideNumber: undefined,
  });

  for (const sec of SECOES) {
    const crumbs = [];
    let cx = 0.5;
    SECOES.forEach((nome) => {
      const w = nome.length * 0.062 + 0.08;
      crumbs.push({ text: { text: nome, options: { x: cx, y: 5.2, w, h: 0.25, fontSize: 8, margin: 0, bold: nome === sec, color: nome === sec ? C.accent1 : "8A94A6" } } });
      cx += w + 0.12;
    });
    pres.defineSlideMaster({
      title: "SECAO_" + sec.normalize("NFD").replace(/[̀-ͯ]/g, "").toUpperCase(),
      background: { color: C.background1 },
      margin: [0.5, 0.5, 0.6, 0.5],
      objects: [
        { placeholder: { options: { name: "aba", type: "body", x: 0.35, y: 0.22, w: 2.25, h: 0.52, fontFace: "Cambria", bold: true, fontSize: 16, color: C.background1, valign: "middle", margin: 0 }, text: "" } },
        { placeholder: { options: { name: "title", type: "title", x: 0.5, y: 0.95, w: 9.0, h: 0.5, fontFace: "Calibri", bold: true, fontSize: 18, color: C.accent1, align: "left", valign: "middle", margin: 0 }, text: "" } },
        ...crumbs,
        { image: { path: "logo.png", x: 9.28, y: 4.92, h: 0.55, w: 0.39 } },
      ],
      slideNumber: { x: 8.75, y: 5.2, w: 0.4, h: 0.25, fontSize: 8, color: "8A94A6", align: "right" },
    });
  }
  const L = (sec) => "SECAO_" + sec.normalize("NFD").replace(/[̀-ͯ]/g, "").toUpperCase();

  // ---------- Helpers ----------
  const ICONS = {};
  async function ic(name, color = HEX.navy) {
    const k = name + color;
    if (!ICONS[k]) ICONS[k] = await icon(name, color);
    return ICONS[k];
  }
  const shadow = () => ({ type: "outer", color: "1E2F52", blur: 6, offset: 1.5, angle: 90, opacity: 0.12 });

  function box(slide, x, y, w, h, name, fill = C.background1) {
    slide.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y, w, h, rectRadius: 0.08, fill: { color: fill }, line: { color: C.accent5, width: 0.75 }, shadow: shadow(), objectName: name });
  }
  async function card(slide, { x, y, w, h, icon: iname, title, body, note, name }) {
    box(slide, x, y, w, h, name);
    let tx = x + 0.2;
    if (iname) {
      slide.addShape(pres.shapes.OVAL, { x: x + 0.18, y: y + 0.18, w: 0.5, h: 0.5, fill: { color: C.accent4 }, line: { color: C.accent4 }, objectName: name + " ícone fundo" });
      slide.addImage({ data: await ic(iname), x: x + 0.3, y: y + 0.3, w: 0.26, h: 0.26, objectName: name + " ícone" });
      tx = x + 0.82;
    }
    slide.addText(title, { x: tx, y: y + 0.16, w: x + w - tx - 0.15, h: 0.55, fontFace: "Cambria", bold: true, fontSize: 13, color: C.text2, valign: "middle", margin: 0, isTextBox: true, objectName: name + " título" });
    const runs = [{ text: body, options: { color: C.text1 } }];
    if (note) runs.push({ text: "\n" + note, options: { italic: true, color: C.accent1, breakLine: false } });
    slide.addText(runs, { x: x + 0.2, y: y + 0.78, w: w - 0.4, h: h - 0.9, fontSize: 11.5, valign: "top", margin: 0, isTextBox: true, paraSpaceAfter: 4, objectName: name + " texto" });
  }
  function panel(slide, { x, y, w, h, label, title, body, highlight, name }) {
    slide.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y, w, h, rectRadius: 0.08, fill: { color: C.text2 }, line: { color: C.text2 }, objectName: name });
    slide.addText(label, { x: x + 0.25, y: y + 0.2, w: w - 0.5, h: 0.25, fontSize: 9, bold: true, charSpacing: 1, color: C.accent2, margin: 0, isTextBox: true, objectName: name + " rótulo" });
    slide.addText(title, { x: x + 0.25, y: y + 0.48, w: w - 0.5, h: 0.8, fontFace: "Cambria", bold: true, fontSize: 16, color: C.background1, valign: "top", margin: 0, isTextBox: true, objectName: name + " título" });
    const runs = [{ text: body, options: { color: C.background1, breakLine: true } }];
    if (highlight) runs.push({ text: " ", options: { breakLine: true } }, { text: highlight, options: { color: C.accent2, bold: true } });
    slide.addText(runs, { x: x + 0.25, y: y + 1.35, w: w - 0.5, h: h - 1.5, fontSize: 11.5, valign: "top", margin: 0, isTextBox: true, objectName: name + " texto" });
  }
  function head(slide, aba, titulo) {
    slide.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: -0.35, y: 0.29, w: 3.05, h: 0.52, rectRadius: 0.26, fill: { color: C.accent2 }, line: { color: C.accent2 }, objectName: "Aba detalhe" });
    slide.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: -0.35, y: 0.22, w: 3.0, h: 0.52, rectRadius: 0.26, fill: { color: C.text2 }, line: { color: C.text2 }, objectName: "Aba fundo" });
    slide.addText(aba, { placeholder: "aba" });
    slide.addText(titulo, { placeholder: "title" });
  }

  // ================= 1. Capa =================
  pres.addSection({ title: "Abertura" });
  let s = pres.addSlide({ masterName: "CAPA", sectionTitle: "Abertura" });
  s.addText("ELEMENTOS DE EPIDEMIOLOGIA COMPUTACIONAL · WORKSHOP", { x: 0.5, y: 1.75, w: 9, h: 0.3, align: "center", fontSize: 10, bold: true, charSpacing: 2, color: C.accent3, margin: 0, isTextBox: true, objectName: "Disciplina" });
  s.addText("O que os modelos SIR e SEIR-SEI explicam das ondas de chikungunya em Recife", { x: 1.0, y: 2.1, w: 8, h: 1.05, align: "center", fontFace: "Cambria", bold: true, fontSize: 26, color: C.accent1, valign: "middle", margin: 0, isTextBox: true, objectName: "Título" });
  s.addText("do modelo clássico ao modelo com o mosquito explícito", { x: 1.0, y: 3.18, w: 8, h: 0.35, align: "center", italic: true, fontSize: 14, color: C.text1, margin: 0, isTextBox: true, objectName: "Subtítulo" });
  s.addText("Leandro Cesar", { x: 1.0, y: 3.75, w: 8, h: 0.32, align: "center", bold: true, fontSize: 14, color: C.text2, margin: 0, isTextBox: true, objectName: "Autor" });
  s.addText("Profa: Silvana Bocanegra", { x: 1.0, y: 4.07, w: 8, h: 0.28, align: "center", fontSize: 11.5, color: C.text1, margin: 0, isTextBox: true, objectName: "Orientadora" });
  s.addText("Recife, dezembro de 2026", { x: 1.0, y: 4.75, w: 8, h: 0.25, align: "center", fontSize: 10, color: C.text1, margin: 0, isTextBox: true, objectName: "Data" });
  s.addNotes("Bom dia, pessoal. Eu sou o Leandro e vou mostrar o trabalho que fiz para a disciplina de Epidemiologia Computacional.\nA ideia é simples: pegar os modelos clássicos de epidemia e ver o que eles conseguem explicar da chikungunya em Recife. E, principalmente, onde eles erram.\nVou contar aqui o que eu fiz, como fiz e o que encontrei.");

  // ================= 2. Motivação =================
  pres.addSection({ title: "Introdução" });
  s = pres.addSlide({ masterName: L("Introdução"), sectionTitle: "Introdução" });
  head(s, "MOTIVAÇÃO", "Recife teve duas epidemias de chikungunya em seis anos");
  const stats = [
    ["9.989", "casos prováveis na primeira onda, em 2015 e 2016", "pico na semana de 14/02/2016"],
    ["16.014", "casos prováveis na segunda onda, em 2021", "pico na semana de 30/05/2021"],
    ["35,7%", "dos moradores de 5 a 65 anos com anticorpos", "inquérito de 2018 e 2019"],
  ];
  stats.forEach(([n, t, d], i) => {
    const x = 0.5 + i * 2.1;
    box(s, x, 1.65, 1.9, 3.25, "Número " + (i + 1));
    s.addText(n, { x: x + 0.15, y: 1.9, w: 1.6, h: 0.75, fontFace: "Cambria", bold: true, fontSize: 30, color: i === 2 ? C.accent3 : C.accent1, margin: 0, isTextBox: true, objectName: "Número " + (i + 1) + " valor" });
    s.addText(t, { x: x + 0.15, y: 2.75, w: 1.6, h: 1.2, fontSize: 12.5, color: C.text1, valign: "top", margin: 0, isTextBox: true, objectName: "Número " + (i + 1) + " legenda" });
    s.addText(d, { x: x + 0.15, y: 3.75, w: 1.6, h: 0.55, fontSize: 10.5, italic: true, color: C.accent1, valign: "top", margin: 0, isTextBox: true, objectName: "Número " + (i + 1) + " detalhe" });
  });
  panel(s, { x: 6.85, y: 1.65, w: 2.65, h: 3.25, label: "A DOENÇA", title: "Febre e dor nas articulações", body: "Vírus transmitido pelo Aedes aegypti. Em uma revisão, 43% dos infectados não estavam recuperados três meses depois.", highlight: "Em 2018, cerca de dois terços da cidade ainda podiam se infectar.", name: "Painel doença" });
  s.addNotes("Recife teve duas epidemias de chikungunya. A primeira foi em 2015 e 2016, com quase 10 mil casos, e a segunda foi em 2021, com 16 mil.\nA chikungunya é uma doença transmitida pelo Aedes aegypti, que é o mesmo mosquito da dengue. Ela causa febre e dor nas articulações, e em algumas pessoas essa dor chega a durar meses.\nDepois da primeira onda, uma pesquisa testou o sangue dos moradores e achou anticorpos em só 35,7% deles. Então dá para dizer que basicamente dois terços da cidade não tinham pegado a doença.\nE é com esse número que eu vou testar os modelos.");

  // ================= 3. O problema =================
  s = pres.addSlide({ masterName: L("Introdução"), sectionTitle: "Introdução" });
  head(s, "O PROBLEMA", "O SIR clássico erra o tamanho e o ritmo da epidemia");
  box(s, 0.5, 1.65, 4.1, 2.35, "Coluna SIR");
  s.addText("O SIR prevê", { x: 0.75, y: 1.8, w: 3.6, h: 0.35, fontFace: "Cambria", bold: true, fontSize: 14, color: C.text2, margin: 0, isTextBox: true, objectName: "SIR título" });
  s.addText("com R0 = 3,4, a média da literatura", { x: 0.75, y: 2.13, w: 3.6, h: 0.28, fontSize: 10.5, italic: true, color: C.accent1, margin: 0, isTextBox: true, objectName: "SIR subtítulo" });
  box(s, 5.4, 1.65, 4.1, 2.35, "Coluna Recife", C.background2);
  s.addText("Recife observou", { x: 5.65, y: 1.8, w: 3.6, h: 0.35, fontFace: "Cambria", bold: true, fontSize: 14, color: C.text2, margin: 0, isTextBox: true, objectName: "Recife título" });
  s.addText("notificações e inquérito sorológico", { x: 5.65, y: 2.13, w: 3.6, h: 0.28, fontSize: 10.5, italic: true, color: C.accent1, margin: 0, isTextBox: true, objectName: "Recife subtítulo" });
  const pares = [["96%", "da população infectada", "36%", "com anticorpos"], ["38 dias", "do primeiro caso ao pico", "6 a 7 meses", "até o pico da primeira onda"]];
  pares.forEach(([a, al, b, bl], i) => {
    const y = 2.55 + i * 0.7;
    s.addText(a, { x: 0.75, y, w: 1.45, h: 0.55, fontFace: "Cambria", bold: true, fontSize: 20, color: C.accent3, valign: "middle", margin: 0, isTextBox: true, objectName: "SIR valor " + (i + 1) });
    s.addText(al, { x: 2.25, y, w: 2.2, h: 0.55, fontSize: 12, color: C.text1, valign: "middle", margin: 0, isTextBox: true, objectName: "SIR rótulo " + (i + 1) });
    s.addText(b, { x: 5.65, y, w: 1.75, h: 0.55, fontFace: "Cambria", bold: true, fontSize: 20, color: C.accent6, valign: "middle", margin: 0, isTextBox: true, objectName: "Recife valor " + (i + 1) });
    s.addText(bl, { x: 7.45, y, w: 1.9, h: 0.55, fontSize: 12, color: C.text1, valign: "middle", margin: 0, isTextBox: true, objectName: "Recife rótulo " + (i + 1) });
  });
  s.addShape(pres.shapes.OVAL, { x: 4.73, y: 2.53, w: 0.55, h: 0.55, fill: { color: C.text2 }, line: { color: C.text2 }, objectName: "Versus fundo" });
  s.addText("vs", { x: 4.73, y: 2.53, w: 0.55, h: 0.55, align: "center", valign: "middle", bold: true, fontSize: 12, color: C.background1, margin: 0, isTextBox: true, objectName: "Versus" });
  s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: 0.5, y: 4.25, w: 9.0, h: 0.75, rectRadius: 0.08, fill: { color: C.text2 }, line: { color: C.text2 }, objectName: "Pergunta fundo" });
  s.addText([{ text: "PERGUNTA   ", options: { bold: true, color: C.accent2, fontSize: 10, charSpacing: 1 } }, { text: "O que um modelo compartimental consegue explicar dessas ondas, e onde ele falha?", options: { color: C.background1, fontSize: 14, fontFace: "Cambria", bold: true } }], { x: 0.75, y: 4.25, w: 8.5, h: 0.75, valign: "middle", margin: 0, isTextBox: true, objectName: "Pergunta" });
  s.addNotes("Comecei pelo modelo SIR, com o R0 de 3,4, que é o que a literatura usa.\nPor ele, 96% da cidade pegaria chikungunya, e o pico viria em pouco mais de um mês.\nEm Recife foi bem diferente: uns 36% se infectaram, e o pico levou seis ou sete meses para chegar.\nSó que o SIR não tem o mosquito, nem o tempo que a pessoa leva para começar a transmitir. Então a pergunta foi: se eu colocar isso no modelo, ele melhora?");

  // ================= 4. Referencial =================
  pres.addSection({ title: "Referencial" });
  s = pres.addSlide({ masterName: L("Referencial"), sectionTitle: "Referencial" });
  head(s, "REFERENCIAL", "O que a literatura já oferece e o que faltava para Recife");
  const refs = [
    ["FaMosquito", "Ross e Macdonald", "O mosquito precisa sobreviver à incubação para transmitir."],
    ["FaHourglassHalf", "Latência muda a epidemia", "No humano e no mosquito, ela altera o pico e o tamanho final (Manore et al., 2014)."],
    ["FaChartColumn", "R0 da literatura", "Média de 3,4 entre os estudos reunidos por Haider et al. (2020)."],
    ["FaVialCircleCheck", "Inquérito em Recife", "35,7% com anticorpos, com diferença entre estratos da cidade (Braga et al., 2023)."],
  ];
  for (let i = 0; i < refs.length; i++) {
    const [ico, t, b] = refs[i];
    await card(s, { x: 0.5 + (i % 2) * 3.1, y: 1.65 + Math.floor(i / 2) * 1.67, w: 2.95, h: 1.52, icon: ico, title: t, body: b, name: "Referência " + (i + 1) });
  }
  panel(s, { x: 6.85, y: 1.65, w: 2.65, h: 3.19, label: "CONTRIBUIÇÃO", title: "Mosquito explícito em Recife", body: "O InfoDengue estima a transmissão pelas notificações. Para Recife, o trabalho mais próximo usa aprendizado de máquina.", highlight: "Aqui: modelo com o mosquito, confrontado com um inquérito local.", name: "Painel contribuição" });
  s.addNotes("Colocar o mosquito no modelo não foi uma ideia minha. Isso já tinha sido proposto lá atrás, por Ross e Macdonald, que mostraram que o mosquito só transmite se viver o bastante para o vírus se desenvolver dentro dele.\nOutros trabalhos também mostraram que esse atraso muda o pico e o tamanho da epidemia.\nPara Recife, o que eu encontrei usava aprendizado de máquina, sem modelar a transmissão.\nO que eu fiz foi juntar as duas coisas: um modelo com mosquito, aplicado a Recife e comparado com a pesquisa de anticorpos da própria cidade.");

  // ================= 5. Dados =================
  pres.addSection({ title: "Metodologia" });
  s = pres.addSlide({ masterName: L("Metodologia"), sectionTitle: "Metodologia" });
  head(s, "DADOS", "Dos arquivos do portal à série semanal de casos prováveis");
  const passos = [
    ["FaDatabase", "Portal da Prefeitura", "um arquivo por ano, de 2015 a 2025"],
    ["FaFilter", "Casos prováveis", "residentes em Recife, exceto descartados"],
    ["FaCalendarWeek", "Por semana e distrito", "semana de início dos sintomas"],
    ["FaClipboardCheck", "Conferência", "15.058 casos no portal contra 14.926 divulgados em 2021"],
  ];
  for (let i = 0; i < passos.length; i++) {
    const [ico, t, b] = passos[i];
    const x = 0.5 + i * 2.32;
    await card(s, { x, y: 1.65, w: 1.98, h: 1.9, icon: ico, title: t, body: b, name: "Passo " + (i + 1) });
    if (i < passos.length - 1) s.addImage({ data: await ic("FaArrowRight", HEX.blue), x: x + 2.04, y: 2.48, w: 0.22, h: 0.22, objectName: "Seta " + (i + 1) });
  }
  await card(s, { x: 0.5, y: 3.75, w: 4.4, h: 1.25, icon: "FaUsers", title: "População", body: "Censo 2022: 1.488.920 habitantes, também por distrito.", name: "Censo" });
  await card(s, { x: 5.1, y: 3.75, w: 4.4, h: 1.25, icon: "FaSyringe", title: "Inquérito sorológico", body: "2.070 moradores de 5 a 65 anos; IgG em 35,7% (IC 95%: 32,6% a 38,9%).", name: "Inquérito" });
  s.addNotes("Os dados eu peguei do portal de dados abertos da Prefeitura, que tem um arquivo por ano. Usei os arquivos de 2015 a 2025.\nEsses arquivos trazem todas as notificações, inclusive as que depois foram descartadas. Então eu contei só os casos prováveis, que é o jeito que o Ministério da Saúde conta: as notificações de quem mora em Recife, tirando as descartadas. E somei por semana.\nPara conferir se a contagem estava certa, comparei com o que a Prefeitura divulgou em 2021, e a diferença ficou abaixo de 1%.");

  // ================= 6. Modelo =================
  s = pres.addSlide({ masterName: L("Metodologia"), sectionTitle: "Metodologia" });
  head(s, "MODELO", "SEIR-SEI: a latência e o mosquito entram no modelo");
  box(s, 0.5, 1.65, 6.3, 3.35, "Moldura do diagrama");
  s.addImage({ path: "fig15_modelo_artigo.png", x: 0.65, y: 1.8, w: 6.0, h: 6.0 * 802 / 1873, altText: "Diagrama do modelo SEIR-SEI: humanos S, E, I, R e mosquitos S, E, I, com as picadas ligando as duas populações", objectName: "Diagrama SEIR-SEI" });
  s.addText([{ text: "R", options: {} }, { text: "hh", options: { subscript: true } }, { text: " = R", options: {} }, { text: "vh", options: { subscript: true } }, { text: " × R", options: {} }, { text: "hv", options: { subscript: true } }, { text: " = 3,18 × 1,07 = 3,4", options: {} }], { x: 0.75, y: 4.42, w: 5.8, h: 0.45, align: "center", fontFace: "Cambria", bold: true, fontSize: 15, color: C.text2, margin: 0, isTextBox: true, objectName: "Equação R" });
  const params = [["Latência humana", "3 dias"], ["Período infeccioso", "6 dias"], ["Incubação no mosquito", "8 dias"], ["Vida média do mosquito", "14 dias"], ["Mosquitos por humano", "4,42"]];
  box(s, 7.0, 1.65, 2.5, 3.35, "Parâmetros");
  s.addText("Parâmetros de partida", { x: 7.2, y: 1.8, w: 2.1, h: 0.35, fontFace: "Cambria", bold: true, fontSize: 13, color: C.text2, margin: 0, isTextBox: true, objectName: "Parâmetros título" });
  params.forEach(([k, v], i) => {
    s.addText(k, { x: 7.2, y: 2.25 + i * 0.52, w: 2.1, h: 0.25, fontSize: 10.5, color: C.text1, margin: 0, isTextBox: true, objectName: "Parâmetro " + (i + 1) });
    s.addText(v, { x: 7.2, y: 2.48 + i * 0.52, w: 2.1, h: 0.25, fontSize: 13, bold: true, color: C.accent1, margin: 0, isTextBox: true, objectName: "Valor " + (i + 1) });
  });
  s.addNotes("Esse é o modelo com mosquito, o SEIR-SEI.\nEm cima estão as pessoas: quem pode pegar, quem pegou mas ainda não transmite, quem está transmitindo e quem já se recuperou. Embaixo estão os mosquitos, com a mesma ideia.\nAs setas cruzadas são as picadas: o mosquito infectado passa o vírus para a pessoa, e a pessoa infectada passa para o mosquito.\nOs tempos vêm de três estudos. A maior parte é do Manore e colegas, de 2014, que reuniram os parâmetros do Aedes aegypti para a chikungunya, como os 6 dias transmitindo e os 14 dias de vida do mosquito. Os 3 dias até a pessoa começar a transmitir batem com o estudo do Rudolph, também de 2014. E os 8 dias de incubação no mosquito vêm do Christofferson, medidos para a linhagem do vírus que circula no Brasil.\nA única coisa que eu ajustei foi a quantidade de mosquitos, para dar o mesmo R0 de 3,4 e comparar com o SIR em pé de igualdade.");

  // ================= 6a. Uma picada de cada vez =================
  {
    s = pres.addSlide({ masterName: L("Metodologia"), sectionTitle: "Metodologia" });
    head(s, "UMA PICADA", "Com o mosquito no meio, a transmissão anda mais devagar");
    box(s, 0.5, 1.65, 9.0, 3.35, "Moldura da animação da picada");
    const pw = 8.5, ph = 8.5 * 500 / 1450, px = 0.75, py = 2.02;
    s.addImage({ path: "picada_a_picada.gif", x: px, y: py, w: pw, h: ph, altText: "Animação de um caso típico: no SIR a pessoa transmite desde o primeiro dia e em 18 dias o vírus passa por quatro pessoas; no SEIR-SEI há 3 dias de espera na pessoa e 8 dias de incubação no mosquito, e em 18 dias são só duas pessoas", objectName: "Animação uma picada de cada vez" });
    const estados = [["F2B544", "pegou, mas ainda não transmite", 2.35], ["B5452F", "transmitindo", 1.25], ["D1D5DB", "recuperado", 1.2]];
    let ex = 0.8;
    estados.forEach(([cor, t, w]) => {
      s.addShape(pres.shapes.RECTANGLE, { x: ex, y: 1.8, w: 0.22, h: 0.14, fill: { color: cor }, line: { color: cor }, objectName: "Cor " + t });
      s.addText(t, { x: ex + 0.3, y: 1.75, w: w - 0.3, h: 0.24, fontSize: 11, color: C.text1, valign: "middle", margin: 0, isTextBox: true, objectName: "Legenda " + t });
      ex += w;
    });
    s.addText("Caso típico; os dias das picadas são ilustrativos.", { x: 5.6, y: 1.75, w: 3.7, h: 0.24, fontSize: 9, italic: true, color: "6B7280", align: "right", valign: "middle", margin: 0, isTextBox: true, objectName: "Nota caso típico" });
    s.addNotes("Esse slide mostra por que o mosquito deixa tudo mais lento, acompanhando um caso típico dia a dia. Amarelo é quem pegou mas ainda não transmite, vermelho é quem está transmitindo.\nNo SIR, em cima, a pessoa já transmite no primeiro dia, e o vírus passa direto para a próxima pessoa.\nNo modelo com mosquito, embaixo, tem duas esperas: três dias até a pessoa começar a transmitir, e oito dias até o vírus se multiplicar dentro do mosquito.\nNo dia 18, o SIR já passou por quatro pessoas, e o modelo com mosquito só por duas. Por isso a onda com mosquito demora mais.");
  }

  // ================= 6b. Simulação =================
  s = pres.addSlide({ masterName: L("Metodologia"), sectionTitle: "Metodologia" });
  head(s, "SIMULAÇÃO", "O mosquito atrasa o pico, mas a onda continua grande");
  box(s, 0.5, 1.65, 6.3, 3.35, "Moldura da animação");
  // GIF só com o que anima; o texto fixo fica em caixas de texto editáveis.
  // Posições tiradas dos eixos em apresentacao/simulacao_gif.py (figura 1200x560).
  const gx = 0.65, gy = 2.0, gw = 6.0, gh = 6.0 * 560 / 1200;
  s.addImage({ path: "simulacao_sir_seirsei.gif", x: gx, y: gy, w: gw, h: gh, altText: "Animação dia a dia dos modelos SIR e SEIR-SEI: o pico do SIR vem no dia 38 e o do SEIR-SEI no dia 271, perto do pico observado em Recife no dia 217; os dois terminam com cerca de 95% da cidade infectada, contra 35,7% medidos no inquérito", objectName: "Animação SIR e SEIR-SEI" });
  const legenda = [["SIR", C.accent3, 0.4], ["SEIR-SEI", C.accent1, 0.8], ["● casos prováveis em Recife", C.text1, 2.3]];
  let lx = gx + 0.075 * gw;
  legenda.forEach(([t, cor, w]) => {
    s.addText(t, { x: lx, y: 1.75, w, h: 0.22, fontSize: 11, bold: t !== legenda[2][0], color: cor, valign: "middle", margin: 0, isTextBox: true, objectName: "Legenda " + t.replace("● ", "") });
    lx += w;
  });
  s.addText("Quando vem o pico (cada curva dividida pelo próprio pico)", { x: gx + 0.075 * gw, y: gy + 0.02, w: 4.2, h: 0.22, fontSize: 10.5, bold: true, color: C.text1, valign: "middle", margin: 0, isTextBox: true, objectName: "Título painel pico" });
  s.addText("Quanto da cidade já se infectou", { x: gx + 0.075 * gw, y: gy + 1.34, w: 4.2, h: 0.22, fontSize: 10.5, bold: true, color: C.text1, valign: "middle", margin: 0, isTextBox: true, objectName: "Título painel acumulado" });
  s.addText("dias desde o início da primeira onda (julho de 2015)", { x: gx + 0.075 * gw, y: gy + gh - 0.02, w: 0.755 * gw, h: 0.2, fontSize: 9, align: "center", color: "6B7280", valign: "middle", margin: 0, isTextBox: true, objectName: "Rótulo eixo x" });
  box(s, 7.0, 1.65, 2.5, 3.35, "Números da simulação");
  s.addText("Dia do pico", { x: 7.2, y: 1.8, w: 2.1, h: 0.3, fontFace: "Cambria", bold: true, fontSize: 13, color: C.text2, margin: 0, isTextBox: true, objectName: "Pico título" });
  const picos = [["SIR", "38", C.accent3], ["SEIR-SEI", "271", C.accent1], ["Recife", "≥ 217", C.text2]];
  picos.forEach(([k, v, cor], i) => {
    s.addText(k, { x: 7.2, y: 2.2 + i * 0.36, w: 1.1, h: 0.3, fontSize: 11, bold: true, color: cor, valign: "middle", margin: 0, isTextBox: true, objectName: "Pico " + k });
    s.addText(v, { x: 8.3, y: 2.2 + i * 0.36, w: 1.0, h: 0.3, fontSize: 15, bold: true, color: cor, align: "right", valign: "middle", margin: 0, isTextBox: true, objectName: "Pico valor " + k });
  });
  s.addText("Infectados no fim", { x: 7.2, y: 3.4, w: 2.1, h: 0.3, fontFace: "Cambria", bold: true, fontSize: 13, color: C.text2, margin: 0, isTextBox: true, objectName: "Tamanho título" });
  const tamanhos = [["SIR", "96%", C.accent3], ["SEIR-SEI", "95%", C.accent1], ["Inquérito", "35,7%", C.text2]];
  tamanhos.forEach(([k, v, cor], i) => {
    s.addText(k, { x: 7.2, y: 3.8 + i * 0.36, w: 1.1, h: 0.3, fontSize: 11, bold: true, color: cor, valign: "middle", margin: 0, isTextBox: true, objectName: "Tamanho " + k });
    s.addText(v, { x: 8.3, y: 3.8 + i * 0.36, w: 1.0, h: 0.3, fontSize: 15, bold: true, color: cor, align: "right", valign: "middle", margin: 0, isTextBox: true, objectName: "Tamanho valor " + k });
  });
  s.addNotes("Aqui estão os dois modelos rodando juntos, dia a dia. Vermelho é o SIR, azul é o modelo com mosquito, e os pontos são os casos de Recife.\nEm cima, o SIR chega ao pico no dia 38. O azul demora bem mais, porque o vírus precisa passar pelo mosquito, e o pico vem no dia 271, perto do que aconteceu em Recife.\nEmbaixo, os dois terminam com 95% da cidade infectada, enquanto a pesquisa mediu 35,7%.\nEntão, com o mosquito, o pico chega numa época parecida com a real, mas o número de infectados continua quase três vezes maior do que o medido.");

  // ================= 7. Implementação =================
  s = pres.addSlide({ masterName: L("Metodologia"), sectionTitle: "Metodologia" });
  head(s, "IMPLEMENTAÇÃO", "Como o sistema foi construído e conferido");
  const etapas = [["FaDatabase", "Portal"], ["FaFileCsv", "data/processed"], ["FaCode", "Modelos em R + deSolve"], ["FaCircleCheck", "Conferência"], ["FaChartLine", "Figuras e tabelas"]];
  for (let i = 0; i < etapas.length; i++) {
    const [ico, t] = etapas[i];
    const x = 0.5 + i * 1.86;
    box(s, x, 1.65, 1.55, 1.2, "Etapa " + (i + 1), i === 3 ? C.accent4 : C.background1);
    s.addImage({ data: await ic(ico), x: x + 0.6, y: 1.8, w: 0.35, h: 0.35, objectName: "Etapa " + (i + 1) + " ícone" });
    s.addText(t, { x: x + 0.08, y: 2.2, w: 1.39, h: 0.55, align: "center", fontSize: 11, bold: true, color: C.text2, valign: "middle", margin: 0, isTextBox: true, objectName: "Etapa " + (i + 1) + " nome" });
    if (i < etapas.length - 1) s.addImage({ data: await ic("FaArrowRight", HEX.blue), x: x + 1.6, y: 2.14, w: 0.2, h: 0.2, objectName: "Fluxo seta " + (i + 1) });
  }
  const checks = [
    ["Populações conservadas", "humanos e mosquitos somam o mesmo total em todo passo"],
    ["Crescimento confere com a teoria", "0,0534 por dia simulado contra 0,0533 previsto pelo sistema linearizado"],
    ["Sem surto com R abaixo de 1", "o modelo só cresce quando o número de reprodução passa de 1"],
  ];
  checks.forEach(([t, b], i) => {
    const y = 3.1 + i * 0.63;
    s.addImage({ data: ICONS["FaCircleCheck" + HEX.navy], x: 0.55, y: y + 0.12, w: 0.28, h: 0.28, objectName: "Check " + (i + 1) });
    s.addText([{ text: t + ": ", options: { bold: true, color: C.text2 } }, { text: b, options: { color: C.text1 } }], { x: 1.0, y, w: 5.3, h: 0.52, fontSize: 12, valign: "middle", margin: 0, isTextBox: true, objectName: "Conferência " + (i + 1) });
  });
  panel(s, { x: 6.6, y: 3.05, w: 2.9, h: 1.95, label: "REPRODUTÍVEL", title: "Se um número diverge, o script para", body: "github.com/ledrods/\nepidemiologia-computacional-sir", name: "Painel reprodutível" });
  s.addNotes("Na parte da computação, tudo foi feito em R: um script baixa os dados do portal, e outro resolve os modelos e gera os gráficos.\nAntes de gerar qualquer figura, o código confere se o resultado bate com a teoria. Por exemplo, se a população total se mantém, e se a velocidade de crescimento da simulação é a mesma que a fórmula do modelo prevê: a simulação deu 0,0534 por dia, e a fórmula dá 0,0533.\nSe alguma coisa não bate, o script para. Está tudo no repositório, e dá para refazer todos os resultados com um comando.");

  // ================= 8. As duas ondas =================
  pres.addSection({ title: "Resultados" });
  s = pres.addSlide({ masterName: L("Resultados"), sectionTitle: "Resultados" });
  head(s, "RESULTADOS", "A segunda onda cresceu 2,2 vezes mais rápido que a primeira");
  const fh = 3.4, fw = fh * 1952 / 1364;
  box(s, 0.5, 1.6, fw + 0.2, fh + 0.2, "Moldura das ondas");
  s.addImage({ path: "fig18_ondas_artigo.png", x: 0.6, y: 1.7, w: fw, h: fh, altText: "Casos prováveis semanais em escala log nas duas ondas, com a reta de crescimento e a faixa de abril a julho", objectName: "Gráfico das duas ondas" });
  const ox = 0.5 + fw + 0.45, ow = 9.5 - ox;
  await card(s, { x: ox, y: 1.6, w: ow, h: 1.55, icon: "FaChartLine", title: "2015 e 2016", body: "0,0208 por dia, dobra em 33 dias. Cresceu de setembro a janeiro, no período seco.", name: "Onda 1" });
  await card(s, { x: ox, y: 3.3, w: ow, h: 1.55, icon: "FaCloudRain", title: "2021", body: "0,0458 por dia, dobra em 15 dias. Cresceu de março a maio, no início das chuvas.", name: "Onda 2" });
  s.addNotes("Esse gráfico mostra as duas ondas numa escala em que o crescimento exponencial vira uma reta.\nNa primeira onda, os casos dobravam a cada 33 dias. Em 2021, dobravam a cada 15, ou seja, a segunda cresceu duas vezes mais rápido.\nA faixa azul é o período de chuva, de abril a julho. A primeira onda cresceu no período seco, e a segunda no começo das chuvas, quando costuma ter mais mosquito. Isso pode ajudar a explicar por que a segunda cresceu mais rápido.");

  // ================= 9. R depende do modelo =================
  s = pres.addSlide({ masterName: L("Resultados"), sectionTitle: "Resultados" });
  head(s, "RESULTADOS", "O mesmo crescimento vira números de reprodução diferentes em cada modelo");
  box(s, 0.5, 1.6, 4.5, 3.4, "Moldura do gráfico de R");
  // barras feitas com formas: o gráfico nativo perde os rótulos ao virar Google Slides
  s.addText("Número de reprodução de humano para humano", { x: 0.65, y: 1.72, w: 4.2, h: 0.3, fontSize: 12, bold: true, color: C.text2, align: "center", margin: 0, isTextBox: true, objectName: "Barras título" });
  const barras = [["Literatura", 3.4, "3,40", "9CA3AF"], ["SEIR-SEI", 1.71, "1,71", HEX.blue], ["Inquérito", 1.24, "1,24", HEX.navy], ["SIR", 1.12, "1,12", "B5452F"]];
  const bx = 1.85, escala = 2.45 / 3.4;
  barras.forEach(([rot, v, txt, cor], i) => {
    const y = 2.25 + i * 0.66;
    s.addText(rot, { x: 0.65, y, w: 1.1, h: 0.42, fontSize: 12, bold: true, color: cor, align: "right", valign: "middle", margin: 0, isTextBox: true, objectName: "Barra " + rot + " rótulo" });
    s.addShape(pres.shapes.RECTANGLE, { x: bx, y, w: v * escala, h: 0.42, fill: { color: cor }, line: { color: cor }, objectName: "Barra " + rot });
    s.addText(txt, { x: bx + v * escala + 0.08, y, w: 0.6, h: 0.42, fontSize: 13, bold: true, color: cor, valign: "middle", margin: 0, isTextBox: true, objectName: "Barra " + rot + " valor" });
  });
  s.addShape(pres.shapes.LINE, { x: bx + escala, y: 2.15, w: 0, h: 2.65, line: { color: "6B7280", width: 1, dashType: "dash" }, objectName: "Linha R igual a 1" });
  s.addText("R = 1", { x: bx + escala - 0.3, y: 4.78, w: 0.6, h: 0.18, fontSize: 9, color: "6B7280", align: "center", margin: 0, isTextBox: true, objectName: "Rótulo R igual a 1" });
  box(s, 5.25, 1.6, 4.25, 3.4, "Moldura das fórmulas");
  {
    const fx = 5.45, fw = 3.9;
    s.addText("DO CRESCIMENTO AO R", { x: fx, y: 1.72, w: fw, h: 0.22, fontSize: 9, bold: true, charSpacing: 1, color: C.accent2, margin: 0, isTextBox: true, objectName: "Fórmulas rótulo" });
    s.addText([{ text: "r", options: { italic: true, fontFace: "Cambria" } }, { text: " = 0,0208 por dia, crescimento da primeira onda" }], { x: fx, y: 1.95, w: fw, h: 0.22, fontSize: 10, color: "6B7280", margin: 0, isTextBox: true, objectName: "Fórmulas r" });
    const linhas = [
      ["SIR", C.accent3, [{ text: "R = 1 + 6r = 1,12" }], "6 dias transmitindo", 2.25],
      ["SEIR-SEI", C.accent1, [{ text: "R = (1+3r)(1+6r)(1+5,1r)(1+14r) = 1,71" }], "um parêntese para cada espera: latência, transmissão, incubação e vida do mosquito", 3.0],
      ["Inquérito", C.text2, [{ text: "1 − a = e" }, { text: "−Ra", options: { superscript: true } }, { text: "   a = 0,357  ⇒  R = 1,24" }], "a = fração da cidade que já se infectou", 3.95],
    ];
    linhas.forEach(([rot, cor, formula, legenda, y]) => {
      s.addText(rot, { x: fx, y, w: fw, h: 0.22, fontSize: 11, bold: true, color: cor, margin: 0, isTextBox: true, objectName: "Fórmula " + rot + " rótulo" });
      s.addText(formula, { x: fx, y: y + 0.23, w: fw, h: 0.3, fontFace: "Cambria", fontSize: 13, color: C.text1, margin: 0, valign: "middle", isTextBox: true, objectName: "Fórmula " + rot });
      s.addText(legenda, { x: fx, y: y + 0.54, w: fw, h: 0.36, fontSize: 9.5, italic: true, color: "6B7280", valign: "top", margin: 0, isTextBox: true, objectName: "Fórmula " + rot + " legenda" });
    });
  }
  s.addNotes("A partir da velocidade de crescimento dá para calcular o R, mas a conta depende do modelo.\nNo SIR a conta é simples: o R é 1 mais a velocidade vezes os 6 dias que a pessoa passa transmitindo. A primeira onda crescia uns 2% por dia, então dá 1 mais 0,02 vezes 6, que é 1,12.\nNo modelo com mosquito é a mesma ideia, só que agora tem quatro esperas no caminho: os 3 dias até a pessoa transmitir, os 6 dias transmitindo, a incubação no mosquito e a vida dele. Cada espera vira um parêntese, e multiplicando tudo dá 1,71. A incubação aparece como 5,1 dias, e não 8, porque parte dos mosquitos morre antes de terminar. Para quem é da matemática: isso é o mesmo que o maior autovalor do sistema linearizado, só que escrito por etapas.\nA pesquisa de anticorpos usa outra fórmula, a do tamanho final: a fração de quem escapou da doença é e elevado a menos R vezes a fração de quem pegou. Com 35,7% infectados, o R que fecha essa conta é 1,24. E a literatura falava em 3,4.\nOu seja, os mesmos dados dão resultados diferentes dependendo do modelo. Por isso faz mais sentido calibrar a partir do modelo com mosquito.");

  // ================= 10. Nove pontos =================
  s = pres.addSlide({ masterName: L("Resultados"), sectionTitle: "Resultados" });
  head(s, "RESULTADOS", "Em nove comparações com Recife, o SIR erra seis e o SEIR-SEI erra cinco");
  const D = "bad", O = "ok", N = "na";
  const linhas = [
    ["Taxa de ataque", "96,2%", D, "95,0%", D, "35,7% no inquérito"],
    ["Crescimento da 1ª onda", "0,40 por dia", D, "0,053 por dia", D, "0,021 por dia"],
    ["Dias até o pico", "38", D, "271", O, "pelo menos 217"],
    ["Segunda onda", "não ocorre", D, "não ocorre", D, "16.014 casos em 2021"],
    ["Crescimento 2ª sobre 1ª", "0,49", D, "0,59", D, "2,2"],
    ["Razão 2021/1ª por distrito", "1,6 em todos", D, "1,6 em todos", D, "de 0,72 a 2,57"],
    ["Notificação", "não representa", N, "não representa", N, "1 caso para 53 infecções"],
    ["Óbitos", "não representa", N, "não representa", N, "57 na primeira onda"],
    ["Reinfecção", "não ocorre", O, "não ocorre", O, "2021 não a exige"],
  ];
  const tint = { bad: HEX.badTint, ok: HEX.okTint, na: HEX.naTint };
  const hdr = (t) => ({ text: t, options: { bold: true, color: HEX.paper, fill: { color: HEX.navy } } });
  const rows = [[hdr("Ponto"), hdr("SIR"), hdr("SEIR-SEI"), hdr("Recife")]];
  linhas.forEach(([p, a, ta, b, tb, r]) => rows.push([
    { text: p, options: { bold: true, color: HEX.navy } },
    { text: a, options: { fill: { color: tint[ta] } } },
    { text: b, options: { fill: { color: tint[tb] } } },
    { text: r, options: { bold: true, color: HEX.blue } },
  ]));
  s.addTable(rows, { x: 0.5, y: 1.6, w: 7.0, colW: [2.2, 1.45, 1.45, 1.9], rowH: 0.33, fontSize: 10.5, fontFace: "Calibri", color: HEX.ink, border: { type: "solid", pt: 0.75, color: HEX.line }, valign: "middle", margin: [0, 0.08, 0, 0.08], objectName: "Tabela nove pontos" });
  const leg = [["Diverge dos dados", HEX.badTint], ["Concorda", HEX.okTint], ["Não representa", HEX.naTint]];
  leg.forEach(([t, c], i) => {
    s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: 7.8, y: 1.7 + i * 0.42, w: 0.28, h: 0.28, rectRadius: 0.05, fill: { color: c }, line: { color: HEX.line, width: 0.75 }, objectName: "Legenda " + (i + 1) });
    s.addText(t, { x: 8.2, y: 1.7 + i * 0.42, w: 1.3, h: 0.28, fontSize: 10.5, color: C.text1, valign: "middle", margin: 0, isTextBox: true, objectName: "Legenda texto " + (i + 1) });
  });
  s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: 7.75, y: 3.15, w: 1.75, h: 1.75, rectRadius: 0.08, fill: { color: C.text2 }, line: { color: C.text2 }, objectName: "Destaque fundo" });
  s.addText([{ text: "6 de 9", options: { fontFace: "Cambria", bold: true, fontSize: 20, color: C.accent2, breakLine: true } }, { text: "divergências do SIR", options: { fontSize: 10.5, color: C.background1, breakLine: true } }, { text: "5 de 9", options: { fontFace: "Cambria", bold: true, fontSize: 20, color: C.accent2, breakLine: true } }, { text: "do SEIR-SEI", options: { fontSize: 10.5, color: C.background1 } }], { x: 7.9, y: 3.2, w: 1.5, h: 1.65, align: "center", valign: "middle", margin: 0, isTextBox: true, objectName: "Destaque" });
  s.addNotes("Nessa tabela eu comparo os dois modelos com nove coisas observadas em Recife. Vermelho é onde o modelo erra, verde é onde acerta.\nO SIR erra em seis, e o modelo com mosquito erra em cinco.\nO ganho está no tempo até o pico. Mas os dois erram o tamanho da epidemia, nenhum consegue gerar a segunda onda, e os dois tratam todos os distritos da cidade como iguais.\nEntão colocar o mosquito ajudou, mas não resolveu.");

  // ================= 11. Discussão =================
  pres.addSection({ title: "Discussão" });
  s = pres.addSlide({ masterName: L("Discussão"), sectionTitle: "Discussão" });
  head(s, "DISCUSSÃO", "O que pode estar faltando no modelo");
  const cands = [
    ["FaCloudRain", "Sazonalidade do mosquito", "A primeira onda cresceu no período seco e a de 2021 no início das chuvas. Abril a julho concentram cerca de 60% da chuva anual."],
    ["FaMapLocationDot", "Diferenças entre grupos", "A razão entre as ondas foi de 0,72 a 2,57 entre os distritos, contra 1,6 na cidade, e o inquérito mostra estratos diferentes."],
    ["FaHospitalUser", "Notificação", "Cerca de 53 infecções para cada caso provável. A primeira onda coincidiu com a microcefalia, a segunda com a covid-19."],
  ];
  for (let i = 0; i < cands.length; i++) {
    const [ico, t, b] = cands[i];
    await card(s, { x: 0.5 + i * 3.08, y: 1.6, w: 2.84, h: 2.3, icon: ico, title: t, body: b, name: "Candidato " + (i + 1) });
  }
  box(s, 0.5, 4.08, 9.0, 0.92, "Limitações", C.background2);
  s.addText([{ text: "LIMITAÇÕES   ", options: { bold: true, fontSize: 9, charSpacing: 1, color: C.accent3 } }, { text: "Códigos de distrito 546 e 547 sem identificação no dicionário do portal; população do Censo 2022, posterior às ondas; parte do crescimento das notificações pode ser atenção crescente dos serviços.", options: { fontSize: 11.5, color: C.text1 } }], { x: 0.75, y: 4.1, w: 8.5, h: 0.88, valign: "middle", margin: 0, isTextBox: true, objectName: "Limitações texto" });
  s.addNotes("O que falta no modelo? Os dados apontam três possibilidades.\nA primeira é a estação do ano. O número de mosquitos muda com a chuva, e uma queda pode encerrar a onda antes de todo mundo se infectar. Isso também combina com o que a gente viu nas duas ondas: a de 2021, que veio com as chuvas, cresceu mais rápido.\nA segunda é que a cidade não é homogênea: cada distrito teve uma onda diferente.\nA terceira é a notificação. Só uma parte dos casos chega ao sistema, e isso pode ter mudado muito entre 2016, na época da microcefalia, e 2021, com a covid.");

  // ================= 11b. Controle do mosquito =================
  {
    s = pres.addSlide({ masterName: L("Discussão"), sectionTitle: "Discussão" });
    head(s, "CONTROLE", "Cortar mais de 70,6% dos mosquitos impede a onda");
    box(s, 0.5, 1.65, 6.3, 3.35, "Moldura da animação do controle");
    const gx = 0.65, gy = 2.0, gw = 6.0, gh = 6.0 * 560 / 1200;
    s.addImage({ path: "controle_mosquito.gif", x: gx, y: gy, w: gw, h: gh, altText: "Animação de três anos do SEIR-SEI com menos mosquitos desde o primeiro dia: sem controle, 95% da cidade se infecta com pico no dia 271; com metade dos mosquitos, 67% e pico no dia 640; com 70% e 80% a menos, a onda não acontece", objectName: "Animação controle do mosquito" });
    const leg = [["Sem controle", "2F5D8C", 1.0], ["−50% de mosquitos", "C47F12", 1.4], ["−70%", "7C5BA6", 0.55], ["−80%", "2E8B57", 0.55]];
    let lx = gx + 0.075 * gw;
    leg.forEach(([t, cor, w]) => {
      s.addText(t, { x: lx, y: 1.75, w, h: 0.22, fontSize: 11, bold: true, color: cor, valign: "middle", margin: 0, isTextBox: true, objectName: "Legenda " + t });
      lx += w;
    });
    s.addText("Pessoas doentes ao mesmo tempo", { x: gx + 0.075 * gw, y: gy + 0.02, w: 3.5, h: 0.22, fontSize: 10.5, bold: true, color: C.text1, valign: "middle", margin: 0, isTextBox: true, objectName: "Título painel doentes" });
    s.addText("Quanto da cidade já se infectou", { x: gx + 0.075 * gw, y: gy + 1.34, w: 3.5, h: 0.22, fontSize: 10.5, bold: true, color: C.text1, valign: "middle", margin: 0, isTextBox: true, objectName: "Título painel acumulado controle" });
    s.addText("tempo desde o primeiro caso, com o controle valendo desde o início", { x: gx + 0.075 * gw, y: gy + gh - 0.02, w: 0.755 * gw, h: 0.2, fontSize: 9, align: "center", color: "6B7280", valign: "middle", margin: 0, isTextBox: true, objectName: "Rótulo eixo x controle" });
    box(s, 7.0, 1.65, 2.5, 3.35, "Números do controle");
    s.addText("Menos mosquitos", { x: 7.2, y: 1.8, w: 2.1, h: 0.3, fontFace: "Cambria", bold: true, fontSize: 13, color: C.text2, margin: 0, isTextBox: true, objectName: "Controle título" });
    s.addText([{ text: "R", options: { bold: true } }, { text: "          infectados" }], { x: 8.0, y: 2.12, w: 1.3, h: 0.22, fontSize: 9, color: "6B7280", align: "right", margin: 0, isTextBox: true, objectName: "Controle cabeçalho" });
    const linhas = [["Sem controle", "3,4", "95%", "2F5D8C"], ["−50%", "1,7", "67%", "C47F12"], ["−70%", "1,02", "≈ 0", "7C5BA6"], ["−80%", "0,68", "0", "2E8B57"]];
    linhas.forEach(([k, r, a, cor], i) => {
      const y = 2.38 + i * 0.36;
      s.addText(k, { x: 7.2, y, w: 1.1, h: 0.3, fontSize: 11, bold: true, color: cor, valign: "middle", margin: 0, isTextBox: true, objectName: "Controle " + k });
      s.addText(r, { x: 8.15, y, w: 0.45, h: 0.3, fontSize: 12, color: cor, align: "right", valign: "middle", margin: 0, isTextBox: true, objectName: "Controle R " + k });
      s.addText(a, { x: 8.65, y, w: 0.65, h: 0.3, fontSize: 15, bold: true, color: cor, align: "right", valign: "middle", margin: 0, isTextBox: true, objectName: "Controle ataque " + k });
    });
    s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: 7.2, y: 3.85, w: 2.1, h: 1.02, rectRadius: 0.08, fill: { color: "1E2F52" }, line: { color: "1E2F52" }, objectName: "Destaque limite" });
    s.addText([
      { text: "Limite", options: { bold: true, fontSize: 10, color: "F2B544", breakLine: true } },
      { text: "(1 − e) × 3,4 < 1", options: { fontFace: "Cambria", fontSize: 12, color: "FFFFFF", breakLine: true } },
      { text: "e > 1 − 1/3,4 = 70,6%", options: { fontFace: "Cambria", bold: true, fontSize: 12.5, color: "F2B544", breakLine: true } },
      { text: "e = fração de mosquitos cortada", options: { fontSize: 8.5, italic: true, color: "DCE3EC" } },
    ], { x: 7.25, y: 3.88, w: 2.0, h: 0.96, align: "center", valign: "middle", margin: 0, isTextBox: true, objectName: "Destaque limite texto" });
    s.addNotes("Eu também simulei o que acontece se os mosquitos forem reduzidos desde o começo.\nÉ o mesmo modelo, só que com quatro cenários: azul sem controle, amarelo com metade dos mosquitos, e roxo e verde com 70% e 80% a menos.\nCom metade dos mosquitos, a onda ainda vem, só que mais tarde e menor: 67% da cidade em vez de 95%.\nCom 70% a menos, ela quase não cresce: em três anos são umas 60 pessoas. Com 80% a menos, ela nem acontece.\nO limite fica em 70,6%, e dá para ver de onde vem esse número. Cortar uma fração e dos mosquitos multiplica o R por 1 menos e. Para o surto não crescer, esse R novo tem que ficar abaixo de 1. Com o R de 3,4, isso dá e maior que 1 menos 1 sobre 3,4, que é 70,6%.\nAcima disso, cada pessoa infectada passa o vírus, em média, para menos de uma pessoa, e o surto acaba sozinho.");
  }

  // ================= 12. Conclusão =================
  pres.addSection({ title: "Conclusão" });
  s = pres.addSlide({ masterName: L("Conclusão"), sectionTitle: "Conclusão" });
  head(s, "CONCLUSÃO", "O mosquito explica a demora do pico, mas não o número de infectados");
  await card(s, { x: 0.5, y: 1.6, w: 5.9, h: 1.6, icon: "FaCircleCheck", title: "Tempo até o pico", body: "SEIR-SEI: 271 dias. Recife: pelo menos 217. SIR: 38.", note: "A latência e o mosquito corrigem a ordem de grandeza.", name: "Conclusão tempo" });
  await card(s, { x: 0.5, y: 3.4, w: 5.9, h: 1.6, icon: "FaScaleBalanced", title: "Tamanho da epidemia", body: "Ajustado ao crescimento observado, o SEIR-SEI chega a 67,6% de infectados, quase o dobro dos 35,7% do inquérito.", name: "Conclusão tamanho" });
  panel(s, { x: 6.7, y: 1.6, w: 2.8, h: 3.4, label: "PRÓXIMOS PASSOS", title: "Do diagnóstico à calibração", body: "1. Calibrar a primeira onda com mosquitos sazonais e o inquérito como restrição.\n2. Modelo por grupos da cidade.\n3. Cenários de controle vetorial.", highlight: "Eficácia crítica do controle: 70,6%.", name: "Painel próximos passos" });
  s.addNotes("Para concluir: do jeito que estão, nenhum dos dois modelos acerta ao mesmo tempo a velocidade e o tamanho da primeira onda.\nCom o mosquito, o pico chega numa época parecida com a real. Mas, mesmo ajustando o modelo aos dados, ele ainda dá quase o dobro de infectados que a pesquisa mediu.\nComo próximo passo, quero colocar a variação do mosquito ao longo do ano e usar a pesquisa de anticorpos na calibração.\nE, pelo cenário de controle, reduzir mais de 70% dos mosquitos já seria suficiente para impedir o surto.");

  // ================= 13. Encerramento =================
  s = pres.addSlide({ masterName: "CAPA", sectionTitle: "Conclusão" });
  s.addText("Obrigado!", { x: 1.0, y: 1.85, w: 8, h: 0.8, align: "center", fontFace: "Cambria", bold: true, fontSize: 36, color: C.accent1, margin: 0, isTextBox: true, objectName: "Agradecimento" });
  s.addText("Perguntas e comentários são bem-vindos", { x: 1.0, y: 2.65, w: 8, h: 0.35, align: "center", italic: true, fontSize: 14, color: C.text1, margin: 0, isTextBox: true, objectName: "Convite" });
  s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: 2.25, y: 3.3, w: 5.5, h: 0.6, rectRadius: 0.08, fill: { color: C.text2 }, line: { color: C.text2 }, objectName: "Repositório fundo" });
  s.addImage({ data: await ic("FaGithub", HEX.paper), x: 2.5, y: 3.45, w: 0.3, h: 0.3, objectName: "Ícone GitHub" });
  s.addText("github.com/ledrods/epidemiologia-computacional-sir", { x: 2.95, y: 3.3, w: 4.7, h: 0.6, fontSize: 13, bold: true, color: C.background1, valign: "middle", margin: 0, isTextBox: true, objectName: "Repositório" });
  s.addText("Leandro Cesar · Orientadora: Profa. Silvana Bocanegra", { x: 1.0, y: 4.2, w: 8, h: 0.3, align: "center", fontSize: 11.5, color: C.text2, margin: 0, isTextBox: true, objectName: "Créditos" });
  s.addText("Uso de IA declarado no artigo: correção do texto, escrita e revisão do código e conferência das referências.", { x: 1.0, y: 4.75, w: 8, h: 0.3, align: "center", fontSize: 9.5, italic: true, color: C.text1, margin: 0, isTextBox: true, objectName: "Declaração de IA" });
  s.addNotes("É isso. Obrigado pela atenção.");

  await pres.writeFile({ fileName: "apresentacao_chikungunya.pptx" });
  await applyTheme("apresentacao_chikungunya.pptx", THEME);
  console.log("ok");
})();
