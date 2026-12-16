"""Gera o GIF "uma picada de cada vez" para o workshop.

Segue um caso típico pela cadeia de transmissão, com os tempos de R/config.R:
latência humana de 3 dias, 6 dias transmitindo, 8 dias de incubação no mosquito.
No SIR a pessoa transmite logo que se infecta; no SEIR-SEI o vírus precisa
passar pelo mosquito. Os dias das picadas são ilustrativos (um caso típico,
não uma média do modelo). Uso: python apresentacao/picada_gif.py
"""
import io
from pathlib import Path
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
from matplotlib import font_manager
from matplotlib.patches import FancyArrowPatch
from PIL import Image

RAIZ = Path(__file__).resolve().parents[1]
for f in font_manager.findSystemFonts():
    if "Carlito" in f:
        font_manager.fontManager.addfont(f)
plt.rcParams.update({"font.family": "Carlito", "font.size": 15})
NAVY, INK, GRAY, GRID = "#1E2F52", "#1F2937", "#6B7280", "#E5E7EB"
RED, BLUE = "#B5452F", "#2F5D8C"
ESPERA, TRANSMITE, CURADO = "#F2B544", "#B5452F", "#D1D5DB"
T = 18
LATENCIA, INFECCIOSO, INCUBACAO = 3, 6, 8

# Cada linha: rótulo, y, dia em que se infecta, fases [(início, fim, cor)]
def fases_pessoa(dia, latencia):
    return [(dia, dia + latencia, ESPERA),
            (dia + latencia, dia + latencia + INFECCIOSO, TRANSMITE),
            (dia + latencia + INFECCIOSO, 99, CURADO)]

SIR = [(f"pessoa {i + 1}", 8.0 - 0.8 * i, 5 * i, fases_pessoa(5 * i, 0)) for i in range(4)]
MOSQ_DIA = 5
SEI = [
    ("pessoa 1", 3.9, 0, fases_pessoa(0, LATENCIA)),
    ("mosquito", 3.0, MOSQ_DIA, [(MOSQ_DIA, MOSQ_DIA + INCUBACAO, ESPERA), (MOSQ_DIA + INCUBACAO, 99, TRANSMITE)]),
    ("pessoa 2", 2.1, 15, fases_pessoa(15, LATENCIA)),
]
# transmissões: (dia, y origem, y destino, rótulo)
SETAS_SIR = [(5 * (i + 1), SIR[i][1], SIR[i + 1][1], "") for i in range(3)]
SETAS_SEI = [(MOSQ_DIA, 3.9, 3.0, "picada"), (15, 3.0, 2.1, "picada")]


def quadro(dia):
    fig = plt.figure(figsize=(14.5, 5.0), dpi=100)
    ax = fig.add_axes([0.15, 0.11, 0.68, 0.86])
    ax.set_xlim(0, T)
    ax.set_ylim(1.6, 8.85)
    ax.set_xticks(range(0, T + 1, 3))
    ax.set_xticklabels([f"dia {d}" for d in range(0, T + 1, 3)])
    ax.set_yticks([])
    for s in ("top", "right", "left"):
        ax.spines[s].set_visible(False)
    ax.spines["bottom"].set_color("#9CA3AF")
    ax.tick_params(colors=GRAY, labelsize=13)
    for x in range(0, T + 1, 3):
        ax.axvline(x, color=GRID, lw=1, zorder=0)
    ax.axhline(5.12, color="#9CA3AF", lw=1, ls=(0, (4, 4)))

    # nomes das faixas
    fig.text(0.012, ax.transData.transform((0, 8.6))[1] / fig.bbox.height, "SIR (sem mosquito)", color=RED, fontsize=17, fontweight="bold", va="center")
    fig.text(0.012, ax.transData.transform((0, 4.72))[1] / fig.bbox.height, "SEIR-SEI (com mosquito)", color=BLUE, fontsize=17, fontweight="bold", va="center")

    for linhas in (SIR, SEI):
        for rot, y, inicio, fases in linhas:
            ativo = dia >= inicio
            ax.text(-0.25, y, rot, color=INK if ativo else "#C0C4CC", fontsize=15, ha="right", va="center", clip_on=False)
            for a, b, cor in fases:
                if dia > a:
                    ax.barh(y, min(b, dia) - a, left=a, height=0.38, color=cor, zorder=2)

    for d, y0, y1, rot in SETAS_SIR + SETAS_SEI:
        if dia >= d:
            ax.add_patch(FancyArrowPatch((d, y0 - 0.2), (d, y1 + 0.21), arrowstyle="-|>", mutation_scale=16,
                                         color=INK, lw=1.8, zorder=3))
            if rot:
                ax.text(d + 0.15, (y0 + y1) / 2, rot, color=INK, fontsize=13, va="center")

    # explicação dos atrasos do caso com mosquito
    if dia >= 1.5:
        ax.text(1.5, 4.12, "3 dias sem transmitir", color="#8A6200", fontsize=13, ha="center", va="bottom")
    if dia >= 9:
        ax.text(MOSQ_DIA + INCUBACAO / 2, 2.77, "8 dias: o vírus se multiplica no mosquito", color="#8A6200",
                fontsize=13, ha="center", va="top")
    if dia >= 2.5:
        ax.text(3.0, 8.22, "já transmite no dia 0", color=RED, fontsize=13, ha="center", va="bottom")

    # relógio
    ax.axvline(min(dia, T), color=NAVY, lw=2.2, zorder=4)
    fig.text(0.985, 0.97, f"Dia {dia:.0f}", color=NAVY, fontsize=30, fontweight="bold", ha="right", va="top")

    # placar de pessoas infectadas em cada faixa
    n_sir = sum(1 for r, y, i, f in SIR if dia >= i)
    n_sei = sum(1 for r, y, i, f in SEI if dia >= i and r != "mosquito")
    def fy(y):
        return ax.transData.transform((0, y))[1] / fig.bbox.height
    for n, cor, y in ((n_sir, RED, 6.8), (n_sei, BLUE, 3.0)):
        fig.text(0.985, fy(y) + 0.035, f"{n} pessoa{'s' if n > 1 else ''}", color=cor, fontsize=26, fontweight="bold", ha="right", va="center")
        fig.text(0.985, fy(y) - 0.04, "infectada" + ("s" if n > 1 else ""), color=GRAY, fontsize=15, ha="right", va="center")

    buf = io.BytesIO()
    fig.savefig(buf, format="png", facecolor="white")
    plt.close(fig)
    buf.seek(0)
    return Image.open(buf).convert("RGB")


if __name__ == "__main__":
    dias = [round(0.1 * i, 1) for i in range(0, 10 * T + 1)]
    quadros = [quadro(d) for d in dias]
    quadros = [quadros[-1]] * 15 + quadros + [quadros[-1]] * 25
    pal = quadros[-1].quantize(colors=64, method=Image.Quantize.MEDIANCUT)
    q = [im.quantize(palette=pal, dither=Image.Dither.NONE) for im in quadros]
    q[0].save(RAIZ / "apresentacao/picada_a_picada.gif", save_all=True, append_images=q[1:],
              duration=60, loop=0, disposal=1)
    quadros[0].save("/tmp/picada_fim.png")
    quadros[15 + 100].save("/tmp/picada_meio.png")
    print(len(q), "quadros", quadros[0].size)
