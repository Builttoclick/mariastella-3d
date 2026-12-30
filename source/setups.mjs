// setups.mjs: the light and the two jars, in one place for the room, the tracer and the live model
const lin = (h) => [1, 3, 5].map((i) => { const c = parseInt(h.slice(i, i + 2), 16) / 255; return c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4; });
const dir = (az, el) => [Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)];
// the kitchen (room.mjs), metres, the jar at 0,0,0: w1 = left window [z0,y0,z1,y1], w2 = window behind the camera [x0,y0,x1,y1]. sun = direction towards the sun, sunE = its power in the room, jarSun = its power on the jar
export const ROOMS = {
  day: { sun: dir(-2.33, .42), sunE: [34, 28.5, 21], jarSun: [5.2, 4.5, 3.5], sunR: [.05, 0], panel: [6.4, 6.2, 5.8], sky: [9.2, 10.2, 11.6], tree: [1.6, 1.85, 1.0], w1: [-2.38, .06, -.62, 1.5], w2: [.35, -.1, 1.75, 1.35] },
  // the lamp hangs 1.25 m from the jar, behind it to the right; sunR = [half its width as seen from the jar, its distance in mm]
  evening: { sun: dir(2.42, .64), sunE: [0, 0, 0], jarSun: [6.4, 4.1, 2.0], panel: [1.55, 1.18, .82], sunR: [.072, 1250], lampP: [...dir(2.42, .64).map((v) => v * 1.25), .09], lamp: [390, 250, 122], sky: [.42, .68, 1.45], tree: [.035, .06, .08], w1: [-2.38, .06, -.62, 1.5], w2: [.35, -.1, 1.75, 1.35] },
};
// a window as a patch of directions: azimuth centre and half, elevation centre and half
const patch = (P) => { const A = P.map(([x, , z]) => Math.atan2(x, z)), E = P.map(([x, y, z]) => Math.atan2(y, Math.hypot(x, z))), a0 = Math.min(...A) - .02, a1 = Math.max(...A) + .02, e0 = Math.min(...E) - .02, e1 = Math.max(...E) + .02; return [(a0 + a1) / 2, (a1 - a0) / 2, (e0 + e1) / 2, (e1 - e0) / 2]; };
// the two soft panels of a product photographer: tall on the left in front, weaker on the right. They stand on the table PANR mm from the jar. Azimuth centre and half, elevation centre and half (radians)
export const PANELS = [[-1.309, .40, .50, .60], [1.396, .24, .46, .56]], PANR = 240, PANK = [1, .42];
export const windows = (R) => { const [z0, y0, z1, y1] = R.w1; return [patch([[-1.9, y0, z0], [-1.9, y1, z0], [-1.9, y0, z1], [-1.9, y1, z1]]), ...PANELS]; };
export const oldWindow = (R) => { const [a0, b0, a1, b1] = R.w2; return patch([[a0, b0, 2.4], [a0, b1, 2.4], [a1, b0, 2.4], [a1, b1, 2.4], [(a0 + a1) / 2, b1, 2.4]]); }; // the window behind the camera lights the room but is not mirrored: on ribbed plastic it repeats on every ring
export const WOOD = [.4429, .2544, .1144]; // mean colour of the table top, linear
const E0 = { day: [0.8739,0.8057,0.6784], evening: [0.229,0.1545,0.1021] }; // light on the bare table without the sun (trace.mjs mode 5)
// reg: the square of the table where the shadow and the honey light fall (x0, z0, side in mm)
export const SETS = { day: { room: ROOMS.day, page: '#8d8474', gloss: .6, reg: [-60, -60, 330], e0: E0.day, con: [1.24, 1.28, 1.30], lif: [.03, .03, .26] }, evening: { room: ROOMS.evening, page: '#3a2a1c', gloss: .6, reg: [-270, -60, 330], e0: E0.evening, exp: 1.35, vig: 1.75 } };
export const JAR = { j500: { lid: lin('#9a6d38'), lidR: .38, lidM: .10, file: 'label-500' }, j250: { lid: lin('#f2cb12'), lidR: .36, lidM: 0, file: 'label-250' } };
export const SIGMA = [.034, .070, .170]; // what a millimetre of honey takes out of red, green and blue (dark honey, matched to the photos of the real jar)
export const HAZE = [.0024, .010]; // how cloudy: the glow of the sun in it, and how fast it hides what is behind (per mm)
export const lineal = lin;
