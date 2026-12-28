# OpenWRT Control v2.31
Android APK + iOS Scriptable. Colorful professional UI, real router image per
PPPoE user with colored ring/blink, live traffic graph (SIM/ISP), up/down speed
bars, click user/SIM/ISP detail animation, speed KB/s + Mbps both, session
duration + session total data. Features: Home line users, Line বাছো, Speed
edit KB/s, Users, Hotspot, expiry/renew, block, data report, alerts/log,
bot restart, backup, router health. Password only in app; talks to router
REST API at 10.10.10.1 (tp WiFi / local only). In-app update check reads
github mojahidrobi21-ctrl/mikrotik-control update.json.
Build: android/build-apk.sh (JDK17+SDK34, no Gradle). Signing key is excluded from GitHub; keep the local android/debug.keystore for updates. See ASSETS.md for binary assets to restore before a source rebuild.

v2.0: smooth filled wave graph (SIM orange / ISP blue, peak dots, no dashed/zigzag), per-user model router images (no model names), detail stays open on refresh, 2.5s refresh, line ping, expiry list, session total from queue bytes fallback.

v2.4: update download auto-opens Android installer once; installed versionCode is read natively, update prompt hides when current, stale/equal APK is rejected. Android still requires one Install confirmation.

v2.5: manual Refresh button; online user line derives from live ow-sim-users membership + active ow-sim route, ignoring stale display lists.

v2.6: in-app confirm/prompt modal fixes WebView actions (line/speed/block/renew/hotspot/bot restart/backup); exact speed profile patch, hotspot active removal, backup verification, real bot-loop restart.

v2.8: light refresh — fast 2.5s speed/line/CPU (5 REST calls), heavy lists/details every 20s, log/DNS/routes every 30s; Refresh and actions force all data instantly.

v2.9: per-user SIM total + ISP total download/upload (today + all-time)
from router flash/owbot-data.txt accounting (start 2026-12-16, persistent
across reboot, owbot-data-check updates every 5m). App reads the file only
in the 30s slow refresh group; session total unchanged.

v2.10: live-line truth fix — SIM badge only when the ow-sim default route
via SIM gateway 192.168.0.1/ether2 is active; the ISP fallback route in
the ow-sim table no longer makes users show SIM while traffic runs ISP.

v2.12: other-line speed save no longer runs respeed/line-shift verification; it only saves that line's cap and leaves the user on the current line. Current-line speed patches profile + live queue instantly. PPPoE list sorts online users by live speed descending (offline last) with transform-only FLIP animation; open detail stays open.


v2.13: live-line truth fix for ISP-down failover — online badge, cards and graph now derive egress from the active default route in the table each user actually uses (ow-sim for SIM members, main for others). When ISP is down and main fails over via SIM, ISP-preference users correctly show SIM instead of ISP.

v2.14: asymmetric strict line — ISP-assigned PPPoE shows ISP/no SIM rescue when ISP absent; SIM-assigned keeps ISP rescue when SIM absent. Shift now runs respeed-all so profile/list/queue apply instantly.

v2.18: hotspot Renew request waiting section; device gets no internet until Telegram/app Accept.

v2.19: Renew request shows next expiry date in app + Telegram before/after Accept.

v2.22: internet-status truth (3-target ping, 2-fail debounce, live-traffic proof), Link-up vs Internet shown separately, hotspot multi-select Remove, PPPoE compact card buttons (line/Speed/Renew/Block/Remove).

v2.23: expandable PPPoE user card — collapsed card only (image, name, live line, session, total, speed KB/s+Mbps, bars, option chevron); tap expands detail below, one card open at a time across Home/Users, stays open through live refresh. Detail top: ISP-only / SIM-only / ISP+SIM allow mode row with check on current mode (wanmode comment token + preference-line shift, instant, connection-safe), then Speed/Renew/Block/Remove, then SIM/ISP columns (cap, totals, today, per-line Speed). Honest limit: router scripts have no wanmode support yet — SIM-assigned users still get ISP rescue when SIM dies, and ISP-preference users get no SIM rescue; the confirm dialog says so plainly.

v2.24: line-mode semantics — 🔵 ISP-only (ISP down = 🔴 Internet নেই, never
SIM) / 🟠 SIM (ISP backup) / 🔵🟠 ISP+SIM allow (load balance, per-leg
speed), ✓ from wanmode comment token (exact router storage
wanmode=isp|sim|allow;wan=isp|sim;ispK/simK kbit/s, other tokens kept;
legacy wan fallback, v2.23 wanmode=both migrates to allow), Bengali
confirm per rule, new user default ISP-only, allow user in both live
lists counted once with per-leg graph traffic, hotspot same modes with
fixed speed (wanmode+wan+hswan+speedK). Honest limit: full enforcement
needs the router line-mode installer (prepared, not yet installed —
PC route closed); until then the app saves the exact choice, shows the
single carrying line, and says router update is pending.

v2.25: ISP-only stuck-on-SIM repair — carry never shows SIM for
wanmode=isp; refresh auto-repairs every such PPPoE user (ISP profile,
wan=isp, ow-sim/allow list entries removed, connections cleared,
live lists rebuilt, session stays). ISP-only re-tap also repairs.

v2.28: exact speed — typed KB/s lands exactly (350 KB/s = 2800k profile+queue+token), pair down/up unified app+Telegram, Bengali digits/suffix, invalid pair rejected. Emergency one-time auto-reset removed so Refresh/reinstall never resets speeds or line.

v2.29: false Internet নেই / 0-users fix — empty or unparseable route
reply no longer makes every user carry='none'. Carrying line comes
from mode/live lists/egress; Internet নেই badge only from real ping
failure (or no user traffic). Allow users count on both line cards.
Route query value is URL-encoded and an empty filtered reply no
longer hides the full route list. Regression test reproduces the
2026-12-28 screenshot state (ping ok, routes empty, 5 online).

v2.30: live-traffic truth fix — screenshot 2026-12-28 10:03 showed phone
3.32 MB/s while app Live traffic / user speed / session total were all 0
(SIM 5 users, ISP 0). Cause: PPPoE rate/session came only from ow-live
queue rate/bytes (0 when queue missing/stale-target) and ether counters
were read as rx-bytes/tx-bytes instead of RouterOS rx-byte/tx-byte.
Now per-user rate/session come from <pppoe-user> interface counter
deltas, line graph from ether1/ether2 counter deltas, queue rate is a
fallback/max, cap falls back to token/profile, first open/manual
Refresh takes a short second counter sample, and ow-sim route egress
overrides a stale live display list for SIM-mode counts. Refresh stays
read-only for line/speed/mode.

v2.31: ISP graph/card attribution fix — video 2026-12-28 10:38 showed
somon ISP-only pulling 1,191 KB/s while ISP POE1 card/graph read 0.0
and SIM POE2 graph read 1,658 KB/s (everybody); SIM card big number
89.7 KB/s was upload. Causes: ether line down/up were swapped
(counterRate is PPPoE-oriented, ether rx=download), and ether-only
attribution put ISP-carry traffic counted on ether2 onto SIM.
Now ether down=rx/up=tx, and lineTraffic() reconciles ether totals
against per-user carrying legs: when ISP legs are counted on the SIM
ether (or mirror), graph/card attribute by legs with no double
count, normal state keeps ether totals (hotspot included), and the
line detail + POE report note the misroute so port session totals
(POE1 total is what passed that port since boot) are not read as
current line usage. Regression test reproduces the video numbers.
v2.48: graph/hero speed truth fix — hero big number is actual ISP+SIM total download (breakdown below), graph history is download-only per line (upload no longer mixed in), interface counter rate uses the interface response timestamp (not slow-load completion), stale interface cache holds last rate instead of fake zero, legend/axis show live ISP/SIM KB/s and 30s window, all theme graph variants (bars/donut/gauge/rings/dots) use both lines/total. Not published until Allow.
v2.49: Telegram parity — Users screen bulk panel (select PPPoE+Hotspot, all-at-once ISP-only/SIM-only/ISP+SIM Allow and bulk exact KB/s speed with ISP/SIM/both scope, confirm listing names, per-user readback verify with ok count + failed names, same wanmode/ispK/simK/speedK tokens and owbot-wan/owbot-hsline/owbot-wanmode sync as Telegram); Reports relaxed (snapshot frozen on entry, no 1s repaint, manual Report Refresh with last-time label). Includes v2.48 graph/hero ISP+SIM total fix. Not published until Allow.
