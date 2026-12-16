"""Gera o GIF do controle do mosquito para o workshop.

SEIR-SEI com os parâmetros de R/config.R e a densidade de mosquitos reduzida
desde o primeiro dia em 0%, 50%, 70% e 80%. Reduzir os mosquitos pela fração e
multiplica o R humano-humano por (1 - e); a onda deixa de começar acima de
1 - 1/3,4 = 70,6% (seção de eficácia crítica do artigo).
Conferência: sem controle, pico no dia 271 e 95,0% de infectados.
Uso: python apresentacao/controle_gif.py
"""
import io
from pathlib import Path
import numpy as np
from scipy.integrate import solve_ivp
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
from matplotlib import font_manager
from PIL import Image

RAIZ = Path(__file__).resolve().parents[1]
N = 1488920.0
GAMMA = 1 / 6
R0 = 3.4
T = 1095  # três anos

for f in font_manager.findSystemFonts():
    if "Carlito" in f:
        font_manager.fontManager.addfont(f)
plt.rcParams.update({"font.family": "Carlito", "font.size": 15})
NAVY, INK, GRAY, GRID = "#1E2F52", "#1F2937", "#6B7280", "#E5E7EB"
CENARIOS = [  # redução dos mosquitos, cor, rótulo curto
    (0.0, "#2F5D8C", "Sem controle"),
    (0.5, "#C47F12", "−50%"),
    (0.7, "#7C5BA6", "−70%"),
    (0.8, "#2E8B57", "−80%"),
]


def parametros():
    p = dict(a=0.5, b=0.24, c=0.24, sh=1 / 3, g=GAMMA, sv=1 / 8, mv=1 / 14)
    rhv = p["a"] * p["b"] * p["sv"] / ((p["sv"] + p["mv"]) * p["mv"])
    rvh_por_m = p["a"] * p["c"] / p["g"]
    p["m"] = R0 / (rhv * rvh_por_m)
    return p


def seirsei(reducao):
    p = parametros()
    nv = p["m"] * (1 - reducao) * N

    def f(t, y):
        sh, eh, ih, rh, sv, ev, iv = y
        lh = p["a"] * p["b"] * iv / N
        lv = p["a"] * p["c"] * ih / N
        return [-lh * sh, lh * sh - p["sh"] * eh, p["sh"] * eh - p["g"] * ih, p["g"] * ih,
                p["mv"] * nv - lv * sv - p["mv"] * sv, lv * sv - (p["sv"] + p["mv"]) * ev,
                p["sv"] * ev - p["mv"] * iv]

    t = np.arange(0, T + 1, 1.0)
    s = solve_ivp(f, (0, T), [N - 1, 0, 1, 0, nv, 0, 0], t_eval=t, method="LSODA", rtol=1e-9, atol=1e-9)
    sh, eh, ih, rh = s.y[:4]
    return t, ih, (N - sh) / N


t = np.arange(0, T + 1)
SIM = [(r, cor, rot, *seirsei(r)[1:]) for r, cor, rot in CENARIOS]
base = SIM[0]
assert int(t[base[3].argmax()]) == 271 and round(100 * base[4][-1]) == 95


def quadro(dia):
    # Títulos, legenda e rótulo do eixo x são caixas de texto do slide (build.js).
    fig = plt.figure(figsize=(12, 5.6), dpi=100)
    a1 = fig.add_axes([0.075, 0.55, 0.755, 0.35])
    a2 = fig.add_axes([0.075, 0.10, 0.755, 0.33], sharex=a1)
    a1.tick_params(labelbottom=False)
    k = int(dia)
    for a in (a1, a2):
        a.set_xlim(0, T)
        a.set_xticks([0, 182, 365, 547, 730, 912, 1095])
        a.set_xticklabels(["0", "6 m", "1 ano", "1,5", "2 anos", "2,5", "3 anos"])
        a.grid(axis="y", color=GRID, lw=1)
        for s in ("top", "right"):
            a.spines[s].set_visible(False)
        for s in ("left", "bottom"):
            a.spines[s].set_color("#9CA3AF")
        a.tick_params(colors=GRAY, labelsize=13)

    # Painel 1: pessoas doentes ao mesmo tempo
    a1.set_ylim(0, 130000)
    a1.set_yticks([0, 50000, 100000])
    a1.set_yticklabels(["0", "50 mil", "100 mil"])
    for r, cor, rot, ih, ac in SIM:
        a1.plot(t[:k + 1], ih[:k + 1], color=cor, lw=3)
    if dia >= 271:
        a1.text(290, 118000, "sem controle: pico no dia 271", color=CENARIOS[0][1], fontsize=14, fontweight="bold", va="center")
    if dia >= 640:
        a1.text(660, 42000, "−50%: pico no dia 640, menor e mais tarde", color=CENARIOS[1][1], fontsize=14, fontweight="bold", va="center")

    # Painel 2: quanto da cidade já se infectou
    a2.set_ylim(0, 1.05)
    a2.set_yticks([0, 0.25, 0.5, 0.75, 1])
    a2.set_yticklabels(["0%", "25%", "50%", "75%", "100%"])
    alvos = []
    for r, cor, rot, ih, ac in SIM:
        a2.plot(t[:k + 1], ac[:k + 1], color=cor, lw=3)
        alvos.append([ac[k], cor, f"{rot} {100 * ac[k]:.0f}%".replace(".", ",")])
    # rótulos na margem direita, sem sobreposição (de cima para baixo)
    alvos.sort(key=lambda x: -x[0])
    y_ant = 2.0
    for alvo in alvos:
        y = min(alvo[0], y_ant - 0.11)
        alvo[0] = y
        y_ant = y
    menor = min(a[0] for a in alvos)
    if menor < 0.02:
        desloc = 0.02 - menor
        for alvo in alvos:
            alvo[0] += desloc
    for y, cor, txt in alvos:
        a2.text(T + 12, y, txt, color=cor, fontsize=14, fontweight="bold", va="center", clip_on=False)

    fig.text(0.985, 0.97, f"Dia {k}", color=NAVY, fontsize=30, fontweight="bold", ha="right", va="top")
    buf = io.BytesIO()
    fig.savefig(buf, format="png", facecolor="white")
    plt.close(fig)
    buf.seek(0)
    return Image.open(buf).convert("RGB")


if __name__ == "__main__":
    dias = list(range(0, T + 1, 8))
    if dias[-1] != T:
        dias.append(T)
    quadros = [quadro(x) for x in dias]
    # abre no quadro final (imagem estática do PDF), com pausa curta de 1 s
    quadros = [quadros[-1]] * 12 + quadros + [quadros[-1]] * 12
    pal = quadros[-1].quantize(colors=64, method=Image.Quantize.MEDIANCUT)
    q = [im.quantize(palette=pal, dither=Image.Dither.NONE) for im in quadros]
    q[0].save(RAIZ / "apresentacao/controle_mosquito.gif", save_all=True, append_images=q[1:],
              duration=80, loop=0, disposal=1)
    quadros[12 + len(dias) // 2].save("/tmp/controle_meio.png")
    quadros[0].save("/tmp/controle_fim.png")
    for r, cor, rot, ih, ac in SIM:
        print(rot, f"R={R0 * (1 - r):.2f}", f"infectados em 3 anos: {100 * ac[-1]:.2f}% ({ac[-1] * N:.0f} pessoas)")
    print(len(q), "quadros")
