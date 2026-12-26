#!/usr/bin/env python3
"""Build MikroTik Control iOS Scriptable package.

Fix (2026-12-26): the WebView fetch() to http://10.10.10.1/rest/... is
blocked by CORS (Authorization header -> preflight, RouterOS sends no CORS
headers), so login never worked on iPhone. The injected window.Bridge
queues each API call and passes it to the Scriptable side via a blocked
mcbridge:// navigation (shouldAllowRequest); Scriptable performs the
request with its native Request (no CORS, allowInsecureRequest for the
plain-http LAN address) and returns status+body via evaluateJavaScript.
Router images are embedded as data URIs (they were missing files before).
Saved profiles go to the iOS Keychain through the same bridge.
"""
import base64, json, pathlib, zipfile

ROOT = pathlib.Path(__file__).resolve().parent.parent
ASSETS = ROOT / "assets"
OUT = ROOT.parent / "your_files" / "mikrotik-control"
VERSION = "2.12"

BRIDGE_JS = r"""
<script>
window.__mcQ=[];window.__mcBusy=false;window.__mcTo=null;
window.__mcProfiles=__MC_PROFILES__;
function __mcPump(){if(window.__mcBusy||!window.__mcQ.length)return;window.__mcBusy=true;
 var m=window.__mcQ.shift();m.n=Date.now()+Math.random();
 location.href='mcbridge://x?d='+encodeURIComponent(JSON.stringify(m));
 clearTimeout(window.__mcTo);
 window.__mcTo=setTimeout(function(){if(window.__mcBusy){window.__mcBusy=false;
  if(m.id&&window[m.id])window[m.id](0,'timeout - router paoa jay ni');__mcPump();}},25000);}
window.__mcDone=function(id,st,txt){clearTimeout(window.__mcTo);window.__mcBusy=false;
 if(id&&window[id])window[id](st,txt);__mcPump();};
window.Bridge={
 request:function(id,method,url,auth,body){window.__mcQ.push({t:'req',id:id,method:method,url:url,auth:auth,body:body||''});__mcPump();},
 saveSecret:function(k,v){window.__mcProfiles=v;window.__mcQ.push({t:'save',k:k,v:v});__mcPump();},
 loadSecret:function(k,cb){setTimeout(function(){if(window[cb])window[cb](window.__mcProfiles||'');},0);},
 appVersionCode:function(){return 9999;},
 downloadUpdate:function(){}
};
</script>
"""

NATIVE_TAIL = r"""
const wv = new WebView();
async function mcAck(id, st, txt) {
  try { await wv.evaluateJavaScript('window.__mcDone(' + JSON.stringify(id) + ',' + st + ',' + JSON.stringify(txt || '') + ')'); } catch (e) {}
}
async function mcHandle(url) {
  let d = null;
  try { d = JSON.parse(decodeURIComponent(url.split('?d=')[1] || '')); } catch (e) {}
  if (!d) { await mcAck('', 0, ''); return; }
  if (d.t === 'save') {
    try { Keychain.set('mc-' + d.k, d.v); } catch (e) {}
    await mcAck('', 0, '');
    return;
  }
  const req = new Request(d.url);
  req.method = d.method;
  req.headers = { Authorization: d.auth, 'Content-Type': 'application/json' };
  if (d.body) req.body = d.body;
  req.allowInsecureRequest = true;
  req.timeoutInterval = 15;
  let st = 0, txt = '';
  try { txt = await req.loadString(); st = req.response ? req.response.statusCode : 0; }
  catch (e) { st = 0; txt = String((e && e.message) || e); }
  await mcAck(d.id, st, txt || '');
}
wv.shouldAllowRequest = (request) => {
  if (request.url.startsWith('mcbridge://')) { mcHandle(request.url); return false; }
  return true;
};
let mcProfiles = '';
try { if (Keychain.contains('mc-profiles')) mcProfiles = Keychain.get('mc-profiles'); } catch (e) {}
const mcHtml = html.replace('__MC_PROFILES__', JSON.stringify(mcProfiles));
await wv.loadHTML(mcHtml);
await wv.present(true);
"""

def build_html() -> str:
    html = (ASSETS / "index.html").read_text(encoding="utf-8")
    for name in ["router.jpg", "ruijie.jpg", "tenda.jpg", "huawei.jpg", "mercusys.jpg"]:
        b64 = base64.b64encode((ASSETS / name).read_bytes()).decode()
        html = html.replace(name, f"data:image/jpeg;base64,{b64}")
    assert "<script>\nconst $=" in html
    html = html.replace("<script>\nconst $=", BRIDGE_JS + "<script>\nconst $=", 1)
    html = html.replace("v2.12 · password", f"v{VERSION} iOS · password")
    html = html.replace("OpenWRT Control v2.12", f"OpenWRT Control v{VERSION} iOS")
    return html

def build_script() -> str:
    b64 = base64.b64encode(build_html().encode("utf-8")).decode()
    return (
        f"// OpenWRT Control v{VERSION} iOS fix — Scriptable (native Request bridge, no CORS)\n"
        f'const b64 = "{b64}";\n'
        "let html;\n"
        "try { html = Data.fromBase64String(b64).toRawString(); }\n"
        "catch (e) { html = decodeURIComponent(escape(atob(b64))); }\n"
        + NATIVE_TAIL
    )

def main():
    script = build_script()
    (ROOT / "ios" / "MikroTikControl.js").write_text(script, encoding="utf-8")
    pkg = {"name": f"OpenWRT Control v{VERSION}", "script": script,
           "icon": {"color": "blue", "glyph": "wifi"}}
    (ROOT / "ios" / "MikroTikControl.scriptable").write_text(
        json.dumps(pkg, ensure_ascii=False), encoding="utf-8")
    OUT.mkdir(parents=True, exist_ok=True)
    sfile = OUT / f"OpenWRTControl-iOS-v{VERSION}-20261226.scriptable"
    sfile.write_text(json.dumps(pkg, ensure_ascii=False), encoding="utf-8")
    steps = (
        f"OpenWRT Control v{VERSION} iOS — সহজ ধাপ\n"
        "1. Scriptable খুলে পুরোনো MikroTik Control script থাকলে আগে delete করো।\n"
        "2. PPPoE user-এর WiFi-তে iPhone connect করো।\n"
        f"3. Zip খুলে OpenWRTControl-iOS-v{VERSION}-20261226.scriptable ফাইলে চাপ দাও।\n"
        "4. Share / Open with এলে Scriptable বেছে Add/Import করো।\n"
        f"5. Scriptable-এ নতুন OpenWRT Control v{VERSION} চালাও (পুরোনোটা নয়)।\n"
        "6. Address 10.10.10.1 রেখে username + password দিয়ে CONNECT করো।\n"
    )
    zfile = OUT / f"OpenWRTControl-iOS-v{VERSION}-20261226.zip"
    with zipfile.ZipFile(zfile, "w", zipfile.ZIP_DEFLATED) as z:
        z.writestr(sfile.name, sfile.read_bytes())
        z.writestr("PORO-bangla-dhap.txt", steps)
    print(sfile, sfile.stat().st_size)
    print(zfile, zfile.stat().st_size)

if __name__ == "__main__":
    main()
