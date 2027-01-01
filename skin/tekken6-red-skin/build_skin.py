#!/usr/bin/env python3
"""Builds buttons.svg from PPSSPP v2.0.2's own buttons.svg, redrawing the controller sprites.
Usage: build_skin.py upstream_buttons.svg boxes.txt out.svg"""
import sys, math, xml.etree.ElementTree as ET
upstream, boxfile, out = sys.argv[1:]
box = {l.split()[0]: tuple(map(float, l.split()[1:])) for l in open(boxfile)}
RED, HOT, BLACK = '#f0141c', '#ff7a6e', '#050000'

def path(d, fill='none', fo=1, stroke='none', sw=0, so=1):
    return (f'<path d="{d}" fill="{fill}" fill-opacity="{fo}" stroke="{stroke}" stroke-width="{sw}" '
            f'stroke-opacity="{so}" stroke-linejoin="round" stroke-linecap="round"/>')
def glow(d, w):  # no SVG filters in PPSSPP, so the glow is stacked strokes
    return ''.join(path(d, stroke=c, sw=w * k, so=o) for c, k, o in
                   ((RED, 3.4, .14), (RED, 2.2, .28), (RED, 1, 1), (HOT, .3, .9)))
def circle(x, y, r):
    return f'M{x-r} {y}a{r} {r} 0 1 0 {2*r} 0a{r} {r} 0 1 0 {-2*r} 0z'
def poly(pts, close=True):
    return 'M' + 'L'.join(f'{x:.1f} {y:.1f}' for x, y in pts) + ('z' if close else '')

def shape(kind, w, h, p):  # outline of a button body, inset by p so the glow is not clipped
    if kind == 'ROUND': return circle(w/2, h/2, min(w, h)/2 - p)
    if kind == 'RECT':
        r = h * .14
        return f'M{p+r} {p}H{w-p-r}Q{w-p} {p} {w-p} {p+r}V{h-p-r}Q{w-p} {h-p} {w-p-r} {h-p}H{p+r}Q{p} {h-p} {p} {h-p-r}V{p+r}Q{p} {p} {p+r} {p}z'
    if kind == 'SHOULDER':
        return f'M{p} {h-p}Q{w*.08} {h*.45} {w*.18} {p+h*.12}Q{w*.24} {p} {w*.5} {p}H{w-p}V{h-p}z'
    return poly([(p, p), (w*.62, p), (w-p, h/2), (w*.62, h-p), (p, h-p)])  # DIR, tip to the right

def body(kind, w, h, pressed):
    sw = max(2.0, min(w, h) * .045); d = shape(kind, w, h, sw*1.8)
    if pressed:  # drawn underneath the idle sprite while the button is held
        return path(d, fill=RED, fo=.95, stroke=HOT, sw=sw)
    return path(d, fill=BLACK, fo=.55) + glow(d, sw) + path(shape(kind, w, h, sw*4), stroke=RED, sw=sw*.35, so=.45)

FONT = {'S': [[(1,0),(0,0),(0,.5),(1,.5),(1,1),(0,1)]], 'E': [[(1,0),(0,0),(0,1),(1,1)], [(0,.5),(.8,.5)]],
        'L': [[(0,0),(0,1),(1,1)]], 'C': [[(1,0),(0,0),(0,1),(1,1)]], 'T': [[(0,0),(1,0)], [(.5,0),(.5,1)]],
        'A': [[(0,1),(.5,0),(1,1)], [(.22,.62),(.78,.62)]], 'R': [[(0,1),(0,0),(1,0),(1,.5),(0,.5),(1,1)]]}
def word(text, w, h):
    n = len(text); lh = h * (.52 if n == 1 else .56); lw = min(lh * .65, w / (n * 1.55)); x = (w - (n*lw + (n-1)*lw*.5)) / 2
    d = ''
    for ch in text:
        d += ''.join(poly([(x + a*lw, (h-lh)/2 + b*lh) for a, b in s], False) for s in FONT[ch]); x += lw * 1.5
    return path(d, stroke=RED, sw=h*.09) + path(d, stroke=HOT, sw=h*.03)

def symbol(name, w, h):
    s = min(w, h); cx, cy = w/2, h/2; p = s * .14; sw = s * .075
    if name == 'CIRCLE': return glow(circle(cx, cy, s/2-p), sw)
    if name == 'CROSS': return glow(f'M{p} {p}L{w-p} {h-p}M{w-p} {p}L{p} {h-p}', sw)
    if name == 'SQUARE': return glow(poly([(p, p), (w-p, p), (w-p, h-p), (p, h-p)]), sw)
    if name == 'TRIANGLE': return glow(poly([(cx, p), (w-p, h-p), (p, h-p)]), sw)
    if name == 'ARROW': return glow(poly([(p, cy), (w-p, p), (w-p, h-p)]), sw)
    if name == 'FAST_FORWARD_LINE': return glow(poly([(w*.3, p), (w*.78, cy), (w*.3, h-p)]), sw)
    if name == 'HAMBURGER': return glow(''.join(f'M{p} {h*k}H{w-p}' for k in (.28, .5, .72)), sw*.8)
    return word(name, w, h)

def stick(name, w, h):
    s = min(w, h); cx, cy = w/2, h/2; sw = s * .03
    if name.startswith('STICK_BG'):
        d = circle(cx, cy, s/2 - sw*1.8)
        return path(d, fill=BLACK, fo=.45) + glow(d, sw) + path(circle(cx, cy, s*.37), stroke=RED, sw=sw*.5, so=.6)
    r = s/2 - sw*1.8; d = circle(cx, cy, r); step = s * .085; dots = ''
    for row in range(-9, 10):
        for col in range(-9, 10):
            x, y = cx + col*step + (row % 2)*step/2, cy + row*step*.87
            if math.hypot(x-cx, y-cy) < r*.72: dots += circle(round(x, 1), round(y, 1), step*.3)
    if name == 'STICK':  # drawn under the knob only while the stick is held
        return path(d, fill=RED, fo=1, stroke=HOT, sw=sw * 2)
    return path(d, fill=BLACK, fo=.85) + path(dots, stroke='#7a0c10', sw=sw*.3) + glow(d, sw)

sprites = {}
for kind in ('ROUND', 'RECT', 'SHOULDER', 'DIR'):
    sprites['I_' + kind] = lambda w, h, k=kind: body(k, w, h, True)
    sprites[f'I_{kind}_LINE'] = lambda w, h, k=kind: body(k, w, h, False)
for n in ('CIRCLE', 'CROSS', 'SQUARE', 'TRIANGLE', 'ARROW', 'FAST_FORWARD_LINE', 'HAMBURGER', 'L', 'R', 'START', 'SELECT'):
    sprites['I_' + n] = lambda w, h, n=n: symbol(n, w, h)
for n in ('STICK', 'STICK_LINE', 'STICK_BG', 'STICK_BG_LINE'):
    sprites['I_' + n] = lambda w, h, n=n: stick(n, w, h)

ET.register_namespace('', 'http://www.w3.org/2000/svg')
tree = ET.parse(upstream); root = tree.getroot()
for parent in list(root.iter()):
    for child in list(parent):
        if child.get('id') in sprites: parent.remove(child)
k = float(root.get('viewBox').split()[2]) / float(root.get('width'))  # pixels -> viewBox units
for name, draw in sprites.items():
    x0, y0, x1, y1 = box[name]; w, h = x1-x0, y1-y0
    frame = f'<path d="M0 0H{w}V{h}H0z" fill="none"/>'  # invisible: keeps the original sprite size
    root.append(ET.fromstring(f'<g xmlns="http://www.w3.org/2000/svg" id="{name}" transform="matrix({k},0,0,{k},{x0*k},{y0*k})">{frame}{draw(w, h)}</g>'))
tree.write(out, encoding='UTF-8', xml_declaration=True)
