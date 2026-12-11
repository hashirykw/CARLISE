import DottedMap from "dotted-map";
import { writeFileSync } from "node:fs";
const map = new DottedMap({ height: 68, grid: "diagonal" });
const cities = [
  { id: "hq", name: "Qingyuan", note: "Factory and HQ", lat: 23.68, lng: 113.06 },
  { id: "sh", name: "Shanghai", note: "Automechanika 2026", lat: 31.23, lng: 121.47 },
  { id: "dxb", name: "Dubai", note: "One-way tint", lat: 25.2, lng: 55.27 },
  { id: "ruh", name: "Riyadh", note: "Automotive tint", lat: 24.71, lng: 46.68 },
  { id: "irq", name: "Iraq", note: "Rabar Shop, distributor", lat: 33.31, lng: 44.36 },
  { id: "nbo", name: "Nairobi", note: "Value tint", lat: -1.29, lng: 36.82 },
  { id: "bkk", name: "Bangkok", note: "Blackout tint", lat: 13.76, lng: 100.5 },
];
const pins = cities.map((c) => ({ ...c, ...map.getPin({ lat: c.lat, lng: c.lng }) }));
const svg = map.getSVG({ radius: 0.24, color: "#3a3b40", shape: "circle", backgroundColor: "transparent" });
const vb = svg.match(/viewBox="([^"]+)"/)[1];
writeFileSync(new URL("../src/worldmap.json", import.meta.url), JSON.stringify({ svg, vb, pins }));
console.log(vb, pins.map((p) => [p.id, p.x.toFixed(1), p.y.toFixed(1)].join(" ")).join(" | "));
