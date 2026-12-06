"""Re-draw the Figma capture JSON as plain HTML so the export can be checked visually
against the original screens (what Figma will receive, not what the browser rendered).
Writes tools/capture_preview.html  →  open with ?s=s1 … s8"""
import base64, json, pathlib, re, html

ui = pathlib.Path(__file__).resolve().parent.parent
dom = (ui / "tools" / "capture_dom.html").read_text(encoding="utf-8")
data = json.loads(base64.b64decode(re.search(r'id="capout" data-b64="([^"]+)"', dom).group(1)).decode("utf-8"))

def rgba(c, k=1):
    return f"rgba({round(c['r']*255)},{round(c['g']*255)},{round(c['b']*255)},{c.get('a',1)*k:.3f})"

out = ['<!doctype html><meta charset="utf-8"><link rel="stylesheet" href="../assets/styles.css">'
       '<style>body{overflow:hidden;background:#fff}.f{position:relative;width:1440px;height:900px;overflow:hidden;display:none}'
       '.f>*,.f *{position:absolute}.t{white-space:pre;line-height:normal;font-family:Anuphan}</style>']
for s in data["screens"]:
    out.append(f'<div class="f" id="{s["id"]}" style="background:{rgba(s["bg"])}">')
    for n in s["nodes"]:          # flat absolute draw, paint order = capture order
        if n["t"] == "box":
            st = [f'left:{n["x"]}px;top:{n["y"]}px;width:{n["w"]}px;height:{n["h"]}px',
                  'border-radius:' + ' '.join(f'{r}px' for r in n["rad"])]
            if n.get("bg"): st.append(f'background:{rgba(n["bg"])}')
            if n.get("grad"): st.append('background-image:linear-gradient(%sdeg,%s)' % (n["grad"]["angle"], ",".join(f'{rgba(x["c"])} {x["pos"]*100}%' for x in n["grad"]["stops"])))
            if n.get("stroke"): st.append(f'box-shadow:inset 0 0 0 {n["stroke"]["w"]}px {rgba(n["stroke"]["c"])}')
            if n.get("sh"): st.append('box-shadow:' + ",".join(f'{"inset " if x["inset"] else ""}{x["x"]}px {x["y"]}px {x["blur"]}px {x["spread"]}px {rgba(x["c"])}' for x in n["sh"]))
            if n.get("lb"): st.append(f'filter:blur({n["lb"]}px)')
            out.append(f'<div style="{";".join(st)}"></div>')
        elif n["t"] == "text":
            out.append(f'<span class="t" style="left:{n["x"]}px;top:{n["y"]}px;font-size:{n["fs"]}px;font-weight:{n["fw"]};letter-spacing:{n["ls"]}px;color:{rgba(n["c"])}">{html.escape(n["chars"])}</span>')
        else:
            out.append(f'<div style="left:{n["x"]}px;top:{n["y"]}px">{n["svg"]}</div>')
    out.append('</div>')
out.append('<script>document.getElementById(new URLSearchParams(location.search).get("s")||"s1").style.display="block"</script>')
(ui / "tools" / "capture_preview.html").write_text("".join(out), encoding="utf-8")
print("ok")
