var wl_ifaces=[["eth1", "0", 0, -1, "Italian63-DEMO-2.4G", "02:00:00:00:50:03", 1, "", "ap"], ["eth2", "1", 1, -1, "Italian63-DEMO-5G", "02:00:00:00:50:04", 1, "", "ap"]];
var wl_bands=[["2"], ["1"]];
/* fictional NVRAM supplied by demo-data.js */
function wl_fface(uidx) {
return wl_ifaces[uidx][1];
}
function wl_unit(uidx) {
return wl_ifaces[uidx][2];
}
function wl_sunit(uidx) {
return wl_ifaces[uidx][3];
}
function wl_uidx(unit) {
for (var u = 0; u < wl_ifaces.length; ++u) {
if (wl_ifaces[u][2] == unit) return u;
}
return -1;
}
function wl_ifidx(ifname) {
for (var u = 0; u < wl_ifaces.length; ++u) {
if (wl_ifaces[u][0] == ifname) return u;
}
return -1;
}
function wl_ifidxx(ifname) {
for (var u = 0; u < wl_ifaces.length; ++u) {
if (wl_ifaces[u][1] == ifname) return u;
}
return -1;
}
function wl_display_ifname(uidx) {
return wl_ifaces[uidx][0]+(wl_sunit(uidx) < 0 ?
' (wl'+wl_fface(uidx)+')' : '')+((wl_bands[uidx].length == 1) ?
((wl_bands[uidx][0] == '1') ? ' / 5 GHz' : ' / 2.4 GHz') : ((nvram['wl'+wl_unit(uidx)+'_nband'] == 1) ?
' / 5 GHz' : ' / 2.4 GHz'));
}
