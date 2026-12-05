import os, glob

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, 'src')
OUT = os.path.join(ROOT, 'dist', '地铁驾驶模拟器.html')

css = open(os.path.join(SRC, 'style.css'), encoding='utf-8').read().strip()
files = sorted(glob.glob(os.path.join(SRC, 'js', '*.js')))
scripts = '\n\n'.join('<script>\n%s\n</script>' % open(f, encoding='utf-8').read().strip() for f in files)

html = """<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="utf-8"/>
<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,minimum-scale=1,user-scalable=no,viewport-fit=cover"/>
<title>地铁驾驶模拟器</title>
<style>
%s
</style>
</head>
<body>
<div id="stage"><canvas id="cv"></canvas></div>
%s
</body>
</html>
""" % (css, scripts)

os.makedirs(os.path.dirname(OUT), exist_ok=True)
open(OUT, 'w', encoding='utf-8').write(html)
print('built %s  (%d modules, %.1f KB)' % (os.path.relpath(OUT, ROOT), len(files), len(html.encode())/1024))
