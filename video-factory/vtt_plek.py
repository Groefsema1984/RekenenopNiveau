#!/usr/bin/env python3
"""Zet elke ondertitel (WebVTT) op een plek waar hij niets in beeld bedekt.
Per cue: kijk in de film (2 beelden/s, 160x90 grijs) hoeveel 'inkt' er in de strook
zit waar de ondertitel komt. Onderaan vrij -> laten staan. Anders: de vrijste strook
(nooit over de kopbalk). Schrijft 'line:NN%' achter de tijdregel."""
import sys, re, json, subprocess, math
import numpy as np
W, H, FPS = 160, 90, 2
REGEL = 0.068      # hoogte van één ondertitelregel (deel van de beeldhoogte), iPad volledig scherm
TEKENS = 48        # tekens per regel
def frames(mp4):
    raw = subprocess.run(['ffmpeg','-loglevel','error','-i',mp4,'-vf',f'fps={FPS},scale={W}:{H}','-f','rawvideo','-pix_fmt','gray','-'],capture_output=True,check=True).stdout
    return np.frombuffer(raw, np.uint8).reshape(-1, H, W)
def tijd(t):
    h,m,s = t.split(':'); return int(h)*3600+int(m)*60+float(s)
def lees(vtt):
    blok = re.split(r'\n\s*\n', open(vtt, encoding='utf-8').read().strip())
    kop, cues = blok[0], []
    for b in blok[1:]:
        r = b.split('\n'); i = next(k for k,x in enumerate(r) if '-->' in x)
        a, z = r[i].split('-->'); z = z.strip().split()[0]
        cues.append({'id': r[:i], 'a': a.strip(), 'z': z, 'tekst': r[i+1:]})
    return kop, cues
def inkt(fr):
    """per beeldrij: deel van de pixels dat afwijkt van de achtergrond (meest voorkomende grijswaarde)"""
    bg = np.bincount(fr.ravel(), minlength=256).argmax()
    # keuring 16 (28-12): lichte vakken (keten, lijst, stappenplan) telden niet mee. Nu telt tekst/lijnen
    # volledig en een licht vak voor een kwart, en alleen het middendeel waar de ondertitel staat.
    b = fr.shape[1]; d = np.abs(fr[:, b//10: b - b//10].astype(np.int16) - int(bg))
    return (d > 22).mean(axis=1) + 0.25 * ((d > 6) & (d <= 22)).mean(axis=1)
def kies(rij, hoog):
    """rij: inkt per beeldrij (max over de cue). hoog: hoogte van de ondertitel in rijen.
    Geeft None (onderaan laten) of de bovenkant in procenten."""
    onder = int(H*0.965)                      # voortgangsbalk helemaal onderaan telt niet
    def last(top): return rij[top:min(top+hoog, onder)].sum()
    if last(onder-hoog) <= 0.6: return None, last(onder-hoog)
    best = min(range(0, onder-hoog+1), key=lambda t: (round(last(t),1), -t))
    return best, last(best)
def breek(tekst, n):
    """verdeel de tekst over n even lange regels (Chrome breekt een verplaatste ondertitel zelf niet af)"""
    w = tekst.split(); doel = len(tekst) / n; regels, nu = [], ''
    for x in w:
        if nu and len(regels) < n - 1 and len(nu) + 1 + len(x) / 2 > doel:
            regels.append(nu); nu = x
        else:
            nu = (nu + ' ' + x).strip()
    return regels + [nu]
def verwerk(mp4, vtt, uit=None, toon=False):
    F = frames(mp4); kop, cues = lees(vtt); rapport = []
    for c in cues:
        a, z = tijd(c['a']), tijd(c['z'])
        idx = [i for i in range(len(F)) if a <= i/FPS <= z] or [min(len(F)-1, int(a*FPS))]
        rij = np.max([inkt(F[i]) for i in idx], axis=0)
        n = max(1, math.ceil(len(' '.join(c['tekst']))/TEKENS))
        hoog = math.ceil((n*REGEL + 0.02)*H)
        top, rest = kies(rij, hoog)
        c['line'] = None if top is None else max(1, round(top/H*100))
        if c['line'] and n > 1 and len(c['tekst']) == 1:
            c['tekst'] = breek(c['tekst'][0], n)
        c['rest'] = round(float(rest), 2)
        rapport.append((c['a'], n, c['line'], c['rest']))
    regels = [kop, '']
    for c in cues:
        regels += c['id'] + [c['a'] + ' --> ' + c['z'] + (f" line:{c['line']}%" if c['line'] else '')] + c['tekst'] + ['']
    open(uit or vtt, 'w', encoding='utf-8').write('\n'.join(regels))
    return rapport
if __name__ == '__main__':
    for p in sys.argv[1:]:
        r = verwerk(p + '.mp4', p + '.vtt')
        verzet = [x for x in r if x[2]]
        print(json.dumps({'film': p, 'cues': len(r), 'verzet': len(verzet), 'bedekt_nog': [x for x in r if x[3] > 0.6]}))
