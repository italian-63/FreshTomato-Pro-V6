var etherstates={"port0": "1000FD", "port1": "1000FD", "port2": "100FD", "port3": "1000FD", "port4": "10FD"};
var etherwans={"port0": "WAN0", "port1": "LAN0", "port2": "LAN1", "port3": "LAN2", "port4": "LAN3"};
var ddnsx=[];
var MAX_BRIDGE_ID=3,MAX_VLAN_ID=15,VLAN_COUNT=16,MAXWAN_NUM=4,MAX_PORT_ID=4,OVPN_CLIENT_COUNT=2,OVPN_SERVER_COUNT=2,WG_INTERFACE_COUNT=3,MAX_WL_IFACES=16; var xifs=[['lan','lan1','lan2','lan3'],['LAN0','LAN1','LAN2','LAN3']];
isup = Object.assign({dnsmasq:1},window.FTDemoServices.runtimeUnits?.(),window.FTDemoServices.vpnUnits());
isup.notice_iptables = '';
isup.notice_ip6tables = '';
isup.notice_cifs = '';
isup.notice_jffs = '';
var jffs2={size:0,free:0};
var cifs1={size:0,free:0};
var cifs2={size:0,free:0};
isup.time = '2026-12-29 12:30:00';
isup.ntp = '';
0
if (typeof stats === 'undefined' || stats.length == 0) stats = { };
stats.dns = [["1.1.1.1","9.9.9.9"],[],[],[]];
