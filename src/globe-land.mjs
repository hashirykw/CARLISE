import DottedMap from "dotted-map";
import proj4 from "proj4";
import { writeFileSync } from "node:fs";
// land points for the 3D globe, as flat [lat, lng, ...] rounded to 0.1°
const map = new DottedMap({ height: 120, grid: "diagonal" });
const inv = (x, y) => proj4(map.proj4String, "WGS84", [map.X_MIN + (x / map.width) * map.X_RANGE, map.Y_MAX - (y / map.height) * map.Y_RANGE]);
const pts = map.getPoints().map((p) => { const [lng, lat] = inv(p.x, p.y); return [Math.round(lat * 10) / 10, Math.round(lng * 10) / 10]; });
// sanity check against a known pin
const pin = map.getPin({ lat: 23.68, lng: 113.06 }); console.log("pin back-projects to", inv(pin.x, pin.y).map((v) => v.toFixed(1)).reverse().join(","));
writeFileSync(new URL("../src/globe-land.json", import.meta.url), JSON.stringify(pts.flat()));
console.log(pts.length, "points", pts.slice(0, 3));
