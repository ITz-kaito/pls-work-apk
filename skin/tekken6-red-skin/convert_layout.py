#!/usr/bin/env python3
"""layout.json -> PPSSPP v2.0.2 ppsspp.ini settings for one screen.
Usage: convert_layout.py width_px height_px android_dpi"""
import json, sys, pathlib
# native sprite sizes in PPSSPP units (equal to SVG pixels)
SIZE = {'shoulder': 115, 'dpad': 59, 'round': 53, 'stick': 123, 'head': 89, 'rect': 79}
# intended sizes as fractions of screen height
WANT = {'shoulder': .30, 'dpad': .15, 'round': .165, 'stick': .34, 'head': .23, 'rect': .2, 'action': .17, 'pause': .1}

def convert(wpx, hpx, dpi):
    L = json.loads((pathlib.Path(__file__).parent / 'layout.json').read_text()); C = L['controls']
    W, H = wpx * 240 / dpi, hpx * 240 / dpi  # PPSSPP units on Android
    def pos(c):
        ax = W if 'right' in c['anchor'] else W / 2 if c['anchor'] == 'center' else 0
        return (ax + c['x'] * H) / W, c['y']
    scale = lambda want, native: round(WANT[want] * H / SIZE[native], 4)
    touch = {'ShowTouchHome': False, 'ShowTouchUnthrottle': False, 'ShowRightAnalogStick': False,
             'DPadSpacing': round(.115 * H / 50, 4), 'ActionButtonSpacing2': round(C['faceButtons']['spread'] * H / 60, 4),
             'LeftStickHeadScale': round(scale('head', 'head') / scale('stick', 'stick'), 4)}
    for prefix, show, key, want, native in (
            ('LKey', 'ShowTouchLTrigger', 'l', 'shoulder', 'shoulder'), ('RKey', 'ShowTouchRTrigger', 'r', 'shoulder', 'shoulder'),
            ('DPad', 'ShowTouchDpad', 'dpad', 'dpad', 'dpad'), ('AnalogStick', 'ShowAnalogStick', 'stick', 'stick', 'stick'),
            ('ActionButtonCenter', None, 'faceButtons', 'round', 'round'), ('StartKey', 'ShowTouchStart', 'start', 'rect', 'rect'),
            ('SelectKey', 'ShowTouchSelect', 'select', 'rect', 'rect'), ('PauseKey', 'ShowTouchPause', 'pause', 'pause', 'round')):
        x, y = pos(C[key]); name = 'ActionButton' if prefix == 'ActionButtonCenter' else prefix
        touch[prefix + 'X'], touch[prefix + 'Y'], touch[name + 'Scale'] = round(x, 4), y, scale(want, native)
        if show: touch[show] = True
    x, y = pos(C['action'])
    touch.update({'fcombo0X': round(x, 4), 'fcombo0Y': y, 'comboKeyScale0': scale('action', 'rect'), 'ShowComboKey0': C['action']['enabled']})
    control = {'ShowTouchControls': True, 'TouchButtonStyle': 2, 'TouchButtonOpacity': round(L['opacity'] * 100),
               'Custom0Mapping': '0x%016x' % (1 << 13),  # hold to fast-forward
               'Custom0Image': 26, 'Custom0Shape': 1, 'Custom0Toggle': False, 'Custom0Repeat': False}
    return W, H, control, touch

def ini(control, touch):
    return ''.join(f'[{n}]\n' + ''.join(f'{k} = {v}\n' for k, v in d.items())
                   for n, d in (('Control', control), ('TouchControls.Landscape', touch)))

if __name__ == '__main__':
    print(ini(*convert(*map(float, sys.argv[1:4]))[2:]), end='')
