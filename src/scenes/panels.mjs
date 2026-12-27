/* panel, camera angle at which it is wrapped (0 = nose, 90 = left side, 180 = tail), test on the panel's box centre */
export const PANELS = [
  ["Front bumper", 22, (c) => c.z < -1.6 && c.y < 0.6], ["Bonnet", 38, (c) => c.z < -1.2 && c.y > 0.6], ["Left front wing", 56, (c) => c.x < -0.8 && c.z < -0.9], ["Left mirror", 72, (c) => c.x < -0.97 && c.y > 0.78],
  ["Screen frame", 86, (c) => c.z > -0.7 && c.z < -0.3 && Math.abs(c.x) < 0.2], ["Left door", 100, (c) => c.x < -0.8 && c.y > 0.5 && c.z < 0.45], ["Left sill", 116, (c) => c.x < -0.7 && c.y < 0.4 && c.z > 0], ["Left rear wing", 134, (c) => c.x < -0.6 && c.z > 1],
  ["Roof buttress", 152, (c) => Math.abs(c.x) < 0.3 && c.z > 0.8 && c.z < 1.15], ["Engine cover", 172, (c) => Math.abs(c.x) < 0.3 && c.y > 0.85 && c.z > 1.15], ["Rear bumper", 194, (c) => Math.abs(c.x) < 0.3 && c.z > 1.8], ["Right rear wing", 232, (c) => c.x > 0.6 && c.z > 1],
  ["Right sill", 252, (c) => c.x > 0.7 && c.y < 0.4 && c.z > 0], ["Right door", 270, (c) => c.x > 0.8 && c.y > 0.5 && c.z < 0.45], ["Right mirror", 292, (c) => c.x > 0.97 && c.y > 0.78], ["Right front wing", 312, (c) => c.x > 0.8 && c.z < -0.9]];
