# ファイルの中身から版の番号を決め、sw.js に書き込む。ファイルを変えたら、公開の前に実行する:  python3 tools/version.py
import hashlib,pathlib,re
root=pathlib.Path(__file__).resolve().parent.parent;sw=root/'sw.js';t=sw.read_text(encoding='utf-8')
files=re.search(r'const FILES=\[(.*?)\]',t).group(1).replace("'",'').split(',');h=hashlib.sha1()
for f in files:h.update((root/('index.html' if f=='./' else f)).read_bytes())
v=h.hexdigest()[:10];sw.write_text(re.sub(r"const VERSION='[^']*'",f"const VERSION='{v}'",t),encoding='utf-8');print(v)
