"""Gera o GIF do workshop: SIR e SEIR-SEI dia a dia, com os parâmetros de R/config.R.

Reimplementa os dois modelos em Python (scipy) só para a animação; os resultados
do artigo vêm do pipeline em R. Conferência: pico no dia 38 (SIR) e 271 (SEIR-SEI),
ataque de 96,2% e 95,0%. Uso: python apresentacao/simulacao_gif.py
"""
import io
from pathlib import Path
import numpy as np
import pandas as pd
from scipy.integrate import solve_ivp
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
from matplotlib import font_manager
from PIL import Image

N=1488920.0
gamma=1/6; R0=3.4
def sir(T=700):
    beta=R0*gamma
    f=lambda t,y:[-beta*y[0]*y[1]/N, beta*y[0]*y[1]/N-gamma*y[1], gamma*y[1]]
    t=np.arange(0,T+1,1.0)
    s=solve_ivp(f,(0,T),[N-1,1,0],t_eval=t,method='LSODA',rtol=1e-9,atol=1e-6)
    S,I,R=s.y; return t,I/N,(I+R)/N
def params():
    p=dict(a=0.5,b=0.24,c=0.24,sh=1/3,g=gamma,sv=1/8,mv=1/14)
    rhv=p['a']*p['b']*p['sv']/((p['sv']+p['mv'])*p['mv']); rvh1=p['a']*p['c']/p['g']
    p['m']=R0/(rhv*rvh1); p['rhv']=rhv; p['rvh']=rvh1*p['m']; return p
def seirsei(T=700):
    p=params(); Nv=p['m']*N
    def f(t,y):
        Sh,Eh,Ih,Rh,Sv,Ev,Iv=y
        lh=p['a']*p['b']*Iv/N; lv=p['a']*p['c']*Ih/N
        return [-lh*Sh, lh*Sh-p['sh']*Eh, p['sh']*Eh-p['g']*Ih, p['g']*Ih,
                p['mv']*Nv-lv*Sv-p['mv']*Sv, lv*Sv-(p['sv']+p['mv'])*Ev, p['sv']*Ev-p['mv']*Iv]
    t=np.arange(0,T+1,1.0)
    s=solve_ivp(f,(0,T),[N-1,0,1,0,Nv,0,0],t_eval=t,method='LSODA',rtol=1e-9,atol=1e-6)
    Sh,Eh,Ih,Rh=s.y[:4]; return t,Ih/N,(Eh+Ih+Rh)/N,p


for f in font_manager.findSystemFonts():
    if "Carlito" in f or "Caladea" in f:
        font_manager.fontManager.addfont(f)
plt.rcParams.update({"font.family": "Carlito", "font.size": 15})

NAVY, BLUE, RED, GOLD, INK, GRAY, GRID = "#1E2F52", "#2F5D8C", "#B5452F", "#C47F12", "#1F2937", "#6B7280", "#E5E7EB"

T = 400
t, i_sir, c_sir = sir(T)
_, i_sei, c_sei, _ = seirsei(T)
RAIZ = Path(__file__).resolve().parents[1]
d = pd.read_csv(RAIZ / "data/processed/chik_recife_semanal.csv", parse_dates=["semana"])
dia0 = pd.Timestamp("2015-07-12")
obs = d[(d.semana >= dia0) & (d.semana <= dia0 + pd.Timedelta(days=T))].copy()
obs["dia"] = (obs.semana - dia0).dt.days
obs["norm"] = obs.provaveis / obs.provaveis.max()
pico = {"SIR": 38, "SEI": int(t[i_sei.argmax()]), "OBS": 217}

def quadro(dia):
    fig, (a1, a2) = plt.subplots(2, 1, figsize=(12, 6.2), dpi=100, sharex=True,
                                 gridspec_kw={"height_ratios": [1.15, 1], "hspace": 0.32})
    fig.subplots_adjust(left=0.075, right=0.83, top=0.86, bottom=0.1)
    k = int(dia)
    for a in (a1, a2):
        a.set_xlim(0, T)
        a.grid(axis="y", color=GRID, lw=1)
        for s in ("top", "right"):
            a.spines[s].set_visible(False)
        for s in ("left", "bottom"):
            a.spines[s].set_color("#9CA3AF")
        a.tick_params(colors=GRAY, labelsize=13)

    # Painel 1: forma e tempo das ondas, cada curva dividida pelo seu pico
    a1.set_ylim(0, 1.12)
    a1.set_yticks([0, 0.5, 1])
    a1.set_yticklabels(["0", "50%", "pico"])
    a1.set_title("Quando vem o pico (cada curva dividida pelo próprio pico)", loc="left", fontsize=15, color=INK, fontweight="bold")
    a1.plot(t[:k + 1], i_sir[:k + 1] / i_sir.max(), color=RED, lw=3)
    a1.plot(t[:k + 1], i_sei[:k + 1] / i_sei.max(), color=BLUE, lw=3)
    o = obs[obs.dia <= dia]
    a1.scatter(o.dia, o.norm, s=22, color=INK, zorder=3)
    if dia >= pico["SIR"]:
        a1.annotate("SIR: pico no dia 38", (38, 1.0), xytext=(52, 1.0), color=RED, fontsize=14, fontweight="bold", va="center")
    if dia >= pico["OBS"]:
        a1.axvline(217, color=INK, lw=1, ls=":")
        a1.text(208, 1.07, "Recife: pico no dia 217", color=INK, fontsize=14, fontweight="bold", ha="right", va="center")
    if dia >= pico["SEI"]:
        a1.text(pico["SEI"] + 22, 0.86, f"SEIR-SEI: pico no dia {pico['SEI']}", color=BLUE, fontsize=14, fontweight="bold", va="center")

    # Painel 2: quanto da cidade já se infectou
    a2.set_ylim(0, 1.05)
    a2.set_yticks([0, 0.25, 0.5, 0.75, 1])
    a2.set_yticklabels(["0%", "25%", "50%", "75%", "100%"])
    a2.set_title("Quanto da cidade já se infectou", loc="left", fontsize=15, color=INK, fontweight="bold")
    a2.axhline(0.357, color=GOLD, lw=2, ls="--")
    a2.text(T + 4, 0.357, "Inquérito\n35,7%", color=GOLD, fontsize=14, fontweight="bold", va="center", clip_on=False)
    a2.plot(t[:k + 1], c_sir[:k + 1], color=RED, lw=3)
    a2.plot(t[:k + 1], c_sei[:k + 1], color=BLUE, lw=3)
    y_sir, y_sei = c_sir[k], c_sei[k]
    if abs(y_sir - y_sei) < 0.1:
        meio = (y_sir + y_sei) / 2
        y_sir, y_sei = meio + 0.05, meio - 0.05
    if abs(y_sir - 0.357) < 0.13:
        y_sir = 0.357 + 0.18 if y_sir > 0.357 else 0.357 - 0.15
    if abs(y_sei - 0.357) < 0.13:
        y_sei = 0.357 + 0.18 if y_sei > 0.357 else 0.357 - 0.15
    y_sei = max(y_sei, 0.02)
    if abs(y_sir - y_sei) < 0.1:
        y_sir = y_sei + 0.1 if y_sir >= y_sei - 0.02 else y_sir
    a2.text(T + 4, y_sir, f"SIR {100 * c_sir[k]:.0f}%", color=RED, fontsize=14, fontweight="bold", va="center", clip_on=False)
    a2.text(T + 4, y_sei, f"SEIR-SEI {100 * c_sei[k]:.0f}%", color=BLUE, fontsize=14, fontweight="bold", va="center", clip_on=False)
    a2.set_xlabel("dias desde o início da primeira onda (julho de 2015)", color=GRAY, fontsize=13)

    # Legenda e contador
    fig.text(0.075, 0.93, "SIR", color=RED, fontsize=16, fontweight="bold")
    fig.text(0.115, 0.93, "SEIR-SEI", color=BLUE, fontsize=16, fontweight="bold")
    fig.text(0.205, 0.93, "● casos prováveis em Recife", color=INK, fontsize=15)
    fig.text(0.97, 0.925, f"Dia {int(dia)}", color=NAVY, fontsize=30, fontweight="bold", ha="right")
    buf = io.BytesIO()
    fig.savefig(buf, format="png", facecolor="white")
    plt.close(fig)
    buf.seek(0)
    return Image.open(buf).convert("RGB")

dias = list(range(0, T + 1, 3))
if dias[-1] != T:
    dias.append(T)
quadros = [quadro(x) for x in dias]
# o quadro final abre o GIF (e vira a imagem estática no PDF); a pausa fica no começo do ciclo
quadros = [quadros[-1]] * 36 + quadros
pal = quadros[-1].quantize(colors=64, method=Image.Quantize.MEDIANCUT)
q = [im.quantize(palette=pal, dither=Image.Dither.NONE) for im in quadros]
q[0].save(RAIZ / "apresentacao/simulacao_sir_seirsei.gif", save_all=True, append_images=q[1:], duration=80, loop=0, disposal=1)
print(len(q), "quadros")
