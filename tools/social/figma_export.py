"""把社群圖模板轉成「自帶一切」的 HTML（CSS 內嵌、圖片轉 base64），給 Figma 的 HTML 匯入用。

    python3 tools/social/figma_export.py tools/social/ig-grid.html out.html

偽元素（::after 螢光底線、::before 小圖示）換成真的元素，匯入後才是獨立圖層。
"""
import base64, mimetypes, pathlib, re, sys

src = pathlib.Path(sys.argv[1]).resolve()
out = pathlib.Path(sys.argv[2])
html = src.read_text(encoding='utf-8')
css = (src.parent / '../social/social.css').resolve().read_text(encoding='utf-8')
css = re.sub(r'@import[^;]+;', '', css)
css += """
.accent::after{display:none}
.accent .hl{position:absolute;left:-.06em;right:-.06em;bottom:.13em;height:.25em;background:var(--ochre);z-index:-1;border-radius:.06em}
.eyebrow::before{display:none}
.eyebrow .dot{width:.6em;height:.6em;background:var(--orange);flex-shrink:0}
.btn-play::before{display:none}
.btn-play .ic{width:.34em;height:.44em;margin-left:.06em;background:currentColor;clip-path:polygon(0 0,40% 0,40% 22%,70% 22%,70% 40%,100% 40%,100% 60%,70% 60%,70% 78%,40% 78%,40% 100%,0 100%)}
"""
html = re.sub(r'<link rel="stylesheet" href="[^"]*social\.css">', '<style>' + css + '</style>', html)
html = html.replace('</head>', """<style>
.h1 .ln{display:flex;justify-content:inherit;white-space:nowrap}
.card .h1 .ln,.copy .h1 .ln{justify-content:center}
.h1 .ln>*{position:relative;display:block}
</style></head>""", 1)

def split_heading(m):
    """標題每一行拆成一列，列裡的每段文字各自一個元素，避免匯入時混排的文字疊在一起。"""
    lines = []
    for line in re.split(r'<br\s*/?>', m.group(2)):
        parts = re.findall(r'<span class="accent">.*?</span>|<em>.*?</em>|[^<]+', line)
        lines.append('<span class="ln">' + ''.join(p if p.startswith('<') else '<span>%s</span>' % p.replace(' ', ' ') for p in parts) + '</span>')
    return m.group(1) + ''.join(lines) + m.group(3)
html = re.sub(r'(<h1 class="h1">)(.*?)(</h1>)', split_heading, html, flags=re.S)
html = re.sub(r'(<span class="accent">)(.*?)(</span>)', r'\1\2<i class="hl"></i>\3', html)
html = html.replace('<p class="eyebrow">', '<p class="eyebrow"><i class="dot"></i>')
html = html.replace('<span class="btn-play"></span>', '<span class="btn-play"><i class="ic"></i></span>')
html = re.sub(r'<script>.*?</script>', '', html, flags=re.S)

def inline(m):
    p = (src.parent / m.group(1)).resolve()
    mime = mimetypes.guess_type(p.name)[0] or 'application/octet-stream'
    return 'src="data:%s;base64,%s"' % (mime, base64.b64encode(p.read_bytes()).decode())
html = re.sub(r'src="(\.\./[^"]+)"', inline, html)
out.write_text(html, encoding='utf-8')
print(out, round(out.stat().st_size / 1e6, 1), 'MB')
