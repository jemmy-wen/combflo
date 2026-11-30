"""把社群圖的 HTML 模板截成 PNG（用本機 Google Chrome 無頭模式，不需安裝套件）。

    python3 tools/social/render.py            # 全部重產
    python3 tools/social/render.py ig-01      # 只產名稱含這些字的

模板裡的圖片用相對路徑指向 dist/assets/，字型從 Google Fonts 載入，所以要有網路。

OG v4 與 LINE 圖文訊息改以 Figma（CombFlo 檔「宣傳素材（OG・EDM）」頁）為準，PNG 從 Figma 匯出，不在這裡產。
line.html 留著當匯入 Figma 的原稿；要再匯入時用 figma_export.py 轉成自帶圖片的 HTML。
"""
import pathlib, subprocess, sys

ROOT = pathlib.Path(__file__).resolve().parents[2]
CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'

# (名稱, 模板, 查詢字串, 寬, 高, 輸出)
JOBS = [
    ('ig-preview',  'tools/social/ig-grid.html',  '',        3240, 1440, 'dist/assets/ig/ig-grid-preview-v1.png'),
    ('ig-01',       'tools/social/ig-grid.html',  '?tile=1', 1080, 1440, 'dist/assets/ig/ig-01-v1.png'),
    ('ig-02',       'tools/social/ig-grid.html',  '?tile=2', 1080, 1440, 'dist/assets/ig/ig-02-v1.png'),
    ('ig-03',       'tools/social/ig-grid.html',  '?tile=3', 1080, 1440, 'dist/assets/ig/ig-03-v1.png'),
]


def render(src, query, w, h, out):
    out = ROOT / out
    out.parent.mkdir(parents=True, exist_ok=True)
    url = (ROOT / src).as_uri() + query
    subprocess.run([CHROME, '--headless=new', '--disable-gpu', '--hide-scrollbars', '--allow-file-access-from-files',
                    '--force-device-scale-factor=1', f'--window-size={w},{h}', '--virtual-time-budget=15000',
                    f'--screenshot={out}', url], check=True, capture_output=True)
    print(out.relative_to(ROOT))


if __name__ == '__main__':
    only = sys.argv[1:]
    for name, src, query, w, h, out in JOBS:
        if not only or any(k in name for k in only):
            render(src, query, w, h, out)
