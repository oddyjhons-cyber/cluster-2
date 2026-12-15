import io, re, json
import numpy as np, pandas as pd
from fastapi import FastAPI, UploadFile, File, Form, HTTPException

app = FastAPI()

def r(x):
    try:
        x = float(x)
        return round(x, 4) if np.isfinite(x) else None
    except Exception:
        return None

def load(name, b):
    n = name.lower()
    try:
        if n.endswith('.csv'): return pd.read_csv(io.BytesIO(b), sep=None, engine='python')
        if n.endswith('.json'): return pd.read_json(io.BytesIO(b))
        return pd.read_excel(io.BytesIO(b))
    except Exception as e:
        raise HTTPException(400, f'Lecture impossible : {e}')

def num(df): return df.select_dtypes('number')

def pick(df, hint, default=True):
    cols = list(num(df).columns)
    for c in sorted(cols, key=lambda c: -len(str(c))):
        if re.search(re.escape(str(c)), hint, re.I): return c
    return cols[-1] if (cols and default) else None

def profile(df, hint):
    N = num(df); st = {}
    for c in N:
        s = N[c].dropna()
        if s.empty: continue
        q1, q3 = s.quantile([.25, .75]); i = q3 - q1
        pos = bool((s > 0).all())
        st[str(c)] = dict(
            moyenne=r(s.mean()), geometrique=r(np.exp(np.log(s).mean())) if pos else None,
            harmonique=r(len(s) / (1 / s).sum()) if pos else None, quadratique=r(np.sqrt((s ** 2).mean())),
            mediane=r(s.median()), mode=r(s.mode().iloc[0]), ecart_type=r(s.std()), variance=r(s.var()),
            q1=r(q1), q3=r(q3), p5=r(s.quantile(.05)), p95=r(s.quantile(.95)),
            aberrantes=int(((s < q1 - 1.5 * i) | (s > q3 + 1.5 * i)).sum()))
    cols = [dict(name=str(c), dtype=str(df[c].dtype), missing=int(df[c].isna().sum())) for c in df]
    dup = int(df.duplicated().sum()); miss = sum(c['missing'] for c in cols)
    notes = []
    if len(df) < 30: notes.append('Moins de 30 observations : les statistiques sont peu fiables.')
    if miss: notes.append(f'{miss} valeurs manquantes.')
    if dup: notes.append(f'{dup} lignes en double.')
    return dict(rows=len(df), cols=len(df.columns), columns=cols, duplicates=dup, stats=st,
                preview=json.loads(df.head(10).to_json(orient='records', date_format='iso')), notes=notes,
                summary=f'{len(df)} lignes, {len(df.columns)} colonnes, {len(st)} variables numériques, {dup} doublons, {miss} valeurs manquantes. ' + ' '.join(notes))

def corr(df, hint):
    N = num(df).dropna(axis=1, how='all')
    if N.shape[1] < 2: return dict(pairs=[], ranking=[], summary='Il faut au moins deux variables numériques.')
    C = N.corr(); cols = list(C.columns)
    pairs = [(a, b, C.loc[a, b]) for i, a in enumerate(cols) for b in cols[i + 1:] if np.isfinite(C.loc[a, b])]
    pairs.sort(key=lambda p: -abs(p[2]))
    t = pick(df, hint, default=False)
    rank = []
    if t is not None and t in C:
        s = C[t].drop(t).dropna(); s = s.reindex(s.abs().sort_values(ascending=False).index)
        rank = [dict(var=str(k), r=r(v)) for k, v in s.items()]
    return dict(target=str(t) if t is not None else None, ranking=rank,
                pairs=[dict(a=str(a), b=str(b), r=r(v)) for a, b, v in pairs[:10]],
                summary=f'Corrélations de Pearson sur {len(N)} observations. Une corrélation n\'établit pas une causalité.')

def anom(df, hint):
    out = []
    for c in num(df):
        s = df[c].dropna(); med = s.median(); mad = (s - med).abs().median()
        if mad == 0: continue
        z = 0.6745 * (s - med) / mad
        for i in z[z.abs() > 3.5].index: out.append(dict(row=int(i), col=str(c), value=r(s[i]), z=r(z[i])))
    out.sort(key=lambda a: -abs(a['z']))
    note = ' Peu de données : détection peu fiable.' if len(df) < 20 else ''
    return dict(anomalies=out[:30], total=len(out),
                summary=f'{len(out)} valeurs atypiques détectées (score z robuste MAD > 3,5).{note}')

def fc(df, hint):
    t = pick(df, hint)
    if t is None: return dict(ok=False, summary='Aucune variable numérique à prévoir.')
    s = df[t].dropna().reset_index(drop=True); n = len(s)
    if n < 12: return dict(ok=False, target=str(t), summary=f'Seulement {n} observations : insuffisant pour une prévision fiable (minimum 12).')
    m = re.search(r'(\d+)', hint); h = min(int(m.group(1)), 36) if m else 6
    k = int(n * .8); x = np.arange(n, dtype=float); y = s.values.astype(float)
    best = None
    for d in (1, 2):
        p = np.polyfit(x[:k], y[:k], d); e = y[k:] - np.polyval(p, x[k:])
        rm = float(np.sqrt((e ** 2).mean()))
        if best is None or rm < best[1]: best = (d, rm, e)
    d, rm, e = best; ss = ((y[k:] - y[k:].mean()) ** 2).sum()
    met = dict(MAE=r(np.abs(e).mean()), RMSE=r(rm), R2=r(1 - (e ** 2).sum() / ss) if ss > 0 else None,
               MAPE=r(np.mean(np.abs(e / y[k:])) * 100) if (y[k:] != 0).all() else None)
    p = np.polyfit(x, y, d); sd = float(np.std(y - np.polyval(p, x), ddof=d + 1))
    xf = np.arange(n, n + h, dtype=float); f = np.polyval(p, xf)
    weak = met['R2'] is None or met['R2'] < 0.3
    return dict(ok=True, target=str(t), horizon=h, model=f'Régression polynomiale de degré {d}',
                history=[r(v) for v in y[-60:]], forecast=[r(v) for v in f],
                lo=[r(v - 1.96 * sd) for v in f], hi=[r(v + 1.96 * sd) for v in f], metrics=met,
                assumptions=['Observations ordonnées et régulières ; horizon en nombre d\'observations (aucune colonne date exploitée).',
                             'La tendance passée se prolonge ; intervalle ≈ 95 % basé sur les résidus.'],
                limits=['Pas de saisonnalité modélisée.'] + (['Performance de validation faible : prévision peu fiable.'] if weak else []),
                summary=f'Prévision de « {t} » sur {h} pas ({"degré " + str(d)}). Validation : MAE={met["MAE"]}, RMSE={met["RMSE"]}, R²={met["R2"]}. ' + ('Fiabilité faible.' if weak else ''))

TASKS = dict(profile=profile, correlations=corr, anomalies=anom, forecast=fc)

@app.post('/analyze')
async def analyze(file: UploadFile = File(...), task: str = Form(...), hint: str = Form('')):
    if task not in TASKS: raise HTTPException(400, 'Tâche inconnue')
    df = load(file.filename or 'x.csv', await file.read())
    if df.empty: raise HTTPException(400, 'Fichier vide')
    return dict(task=task, **TASKS[task](df, hint))
