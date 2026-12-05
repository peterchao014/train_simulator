import re, os, json

SRC = '/home/user/Doubao/chats/38457696531875074/地铁驾驶模拟器.html'
ROOT = '/home/user/Doubao/chats/38457696531875074'
SRCDIR = os.path.join(ROOT, 'src')

s = open(SRC, encoding='utf-8').read()
head_end = s.index('<style>')
style_end = s.index('</style>')
css = s[head_end + len('<style>'):style_end]

m = re.search(r'<script>\n\(function\(\)\{\n', s)
body = s[m.end(): s.rindex('})();\n</script>')]
lines = body.split('\n')

def scan(lines):
    depth = 0; depths = []; inbc = False
    for ln in lines:
        depths.append(depth)
        i = 0; quote = None
        while i < len(ln):
            c = ln[i]
            if inbc:
                if c == '*' and i + 1 < len(ln) and ln[i+1] == '/': inbc = False; i += 2; continue
                i += 1; continue
            if quote:
                if c == '\\': i += 2; continue
                if c == quote: quote = None
                i += 1; continue
            if c == '/' and i + 1 < len(ln):
                if ln[i+1] == '/': break
                if ln[i+1] == '*': inbc = True; i += 2; continue
            if c in '"\'`': quote = c; i += 1; continue
            if c == '{': depth += 1
            elif c == '}': depth -= 1
            i += 1
    return depths

depths = scan(lines)
START = re.compile(r"^(function\s+([A-Za-z_$][\w$]*)|var\s+|const\s+|let\s+|window\.|document\.|/\*|RAIN\s*=|game\s*=)")
starts = [i for i, ln in enumerate(lines)
          if depths[i] == 0 and ln[:1] not in (' ', '\t', '}') and START.match(ln)]

chunks = []
for k, i in enumerate(starts):
    j = starts[k+1] if k+1 < len(starts) else len(lines)
    text = '\n'.join(lines[i:j]).rstrip('\n')
    fm = re.match(r"function\s+([A-Za-z_$][\w$]*)", lines[i])
    name = fm.group(1) if fm else None
    chunks.append({'name': name, 'text': text})

tail = '\n'.join(lines[starts[-1]:]) if False else ''
# 尾段（最后一块之后的部分）
last = starts[-1]
endj = len(lines)
tail_rest = '\n'.join(lines[last:endj]).rstrip('\n')

MOD = {}
def setmod(mod, names):
    for n in names: MOD[n] = mod

setmod('core', ['core_head','stage','cv','ctx','gW','FOCAL','CAMY','camOff',
                'clamp','fog','mix','rr','FONT_STACK','txt','OFF','P',
                'PROF_N','PROF_S','PN','PLAT_LEN','stS','PLAT_IN','profAt',
                'WALL_N','RAIL_N','TIE_N','glowSprite','glowCool'])
setmod('state', ['OVST','game','VMAX','STOP_BACK','DOOR_WAIT','CITIES','CITY_KEYS',
                 'STATION0','stationPos','nextStationAfter','envAt','RAIN','startCity',
                 'setNextStation','toast','layout','toLocal','NOTCH_LO','notchW',
                 'NOTCH_W_TOP','leverY','snapNotch','notchFromY','leverGeom'])
setmod('sim', ['update','completeStop','doOpenDoor','doCloseDoor'])
setmod('world', ['drawBands','drawWallLines','drawFloor','drawWalkway','drawTies','drawRails',
                 'LAMP_X','wallLampQuad','drawLamps','drawStation','quadZ','drawWires','withRange',
                 'quad4p','drawPlatform','drawScreenDoors','drawVignette','drawPlatCapStart',
                 'drawPrevPlat','drawWorld'])
setmod('outdoor', ['drawOutdoor'])
setmod('cockpit', ['CBK_FZ','CBK_HW','CBK_Y0','CBK_Y1','CBK_OX','CBK_XA','CBK_XB','CBK_WY0',
                   'drawCockpit','CAMY_CAB','P3','glassQuad','updateRain','drawWindshieldRain',
                   'wiperGeom','drawWiperBtn','polyFill','drawLever','drawGauge','doorGeom',
                   'canOpenDoor','canCloseDoor','doDoor','drawDoorButtons','drawHUD'])
setmod('content', ['VER','VSTR','ABOUT_TITLE','ABOUT_PARAS'])
setmod('cover', ['MENU_SCALE','COVER_CYCLE','CV_YAW','CV_CAMZ','CV_CAMX','CV_EYE','coverGeom',
                 'coverTrainZ','coverDoorP','coverProj','coverTiles','coverPaintBG','COVER_SD',
                 'coverPaintFG','covCache','coverEnsure','covGlowCache','coverGlow','drawCoverStation'])
setmod('ui', ['menuGeom','aboutBackGeom','drawMenuBg','drawButton','drawMenu','selectGeom','drawSelect',
              'routeGeom','drawRoute','aboutCache','buildAbout','aboutMaxScroll','drawAbout'])
setmod('main', ['lastT','frame','dragging','nearLever','setFromY','inRect','aboutDrag'])

# name 解析：var 名取 var: 前缀
def key(ch):
    if ch['name']:
        return ch['name']
    m2 = re.match(r"var\s+([A-Za-z_$][\w$]*)", ch['text'])
    if m2: return m2.group(1)
    m2 = re.match(r"(?:window\.addEventListener|document\.addEventListener)", ch['text'])
    return None

out = {}
order = ['core','state','sim','world','outdoor','cockpit','content','cover','ui','main']
cur = 'core'
for idx, ch in enumerate(chunks):
    k = key(ch)
    if k and k in MOD:
        cur = MOD[k]
    if ch['text'].strip() == '' :
        continue
    out.setdefault(cur, []).append(ch['text'])

NAMES = {'core':'00-core.js','state':'01-state.js','sim':'02-sim.js','world':'03-world.js',
         'outdoor':'04-outdoor.js','cockpit':'05-cockpit.js','content':'06-content.js',
         'cover':'07-cover.js','ui':'08-ui.js','main':'09-main.js'}

os.makedirs(os.path.join(SRCDIR, 'js'), exist_ok=True)
for k in order:
    txts = out.get(k, [])
    body_txt = '\n\n'.join(t for t in txts if t.strip())
    header = "/* %s —— 地铁驾驶模拟器 %s */\n'use strict';\n\n" % (NAMES[k], VSTR if False else '')
    path = os.path.join(SRCDIR, 'js', NAMES[k])
    open(path, 'w', encoding='utf-8').write("/* 地铁驾驶模拟器 · 模块：%s */\n'use strict';\n\n%s\n" % (NAMES[k], body_txt))
    print(NAMES[k], len(body_txt.split(chr(10))), 'lines')

open(os.path.join(SRCDIR, 'style.css'), 'w', encoding='utf-8').write(css.strip() + '\n')

# 开发版 index.html（引用外链文件）
scripts = '\n'.join('  <script src="js/%s"></script>' % NAMES[k] for k in order)
index = """<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="utf-8"/>
<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,minimum-scale=1,user-scalable=no,viewport-fit=cover"/>
<title>地铁驾驶模拟器</title>
<link rel="stylesheet" href="style.css"/>
</head>
<body>
<div id="stage"><canvas id="cv"></canvas></div>
%s
</body>
</html>
""" % scripts
open(os.path.join(SRCDIR, 'index.html'), 'w', encoding='utf-8').write(index)
print('ok')
