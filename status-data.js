/* fictional NVRAM supplied by demo-data.js */
var nvstat={"size": 65536, "free": 30280};
var etherstates={"port0": "1000FD", "port1": "1000FD", "port2": "100FD", "port3": "1000FD", "port4": "10FD"};
var etherwans={"port0": "WAN0", "port1": "LAN0", "port2": "LAN1", "port3": "LAN2", "port4": "LAN3"};
var anonupdate={"update": "no"};
var sysinfo={"flashsize": 128, "cpuclk": "1000 MHz (dual", "cputemp": 61, "systemtype": "Broadcom BCM4709", "cfeversion": "CFE 1.0.2", "loads": [18350, 11800, 9000], "uptime_s": "2 days, 04:32:18", "jiffies": "12000 1500 2200 84000", "wlsense": "eth1: 48°C / eth2: 52°C", "totalram": 268435456, "totalfreeram": 166723584, "totalswap": 0, "freeswap": 0};
var wlstats=[{"channel": 6, "mhz": 2437, "intf": 0, "nbw": 20, "radio": 1, "rate": 288, "client": 0, "rssi": -45, "noise": -92, "ctrlsb": "None"}, {"channel": 36, "mhz": 5180, "intf": 0, "nbw": 80, "radio": 1, "rate": 1733, "client": 0, "rssi": -42, "noise": -94, "ctrlsb": "Lower"}];
stats = { };
stats.time = '2026-12-29 12:30:00';
stats.wanlease = ["12:45:00","","",""];
stats.wanuptime = ["2 days, 04:32:18","","",""];
stats.wanup = [1,0,0,0];
stats.dns = [["1.1.1.1","9.9.9.9"],[],[],[]];
stats.wanstatus = ["Connected","Disconnected","Disconnected","Disconnected"];

Object.assign(stats,window.FTDemoServices.statusFields());
wlstats=window.FTDemoServices.wirelessStats();

sysinfo.uptime_s=window.FTDemoSystem.uptime();
