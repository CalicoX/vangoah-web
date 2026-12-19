// Two banks of long-exposure light trails. Rasterize once, then composite on scroll.
export function illuminate(host) {
  const surface = document.createElement("canvas");
  surface.width = 3000;
  surface.height = 1480;
  const c = surface.getContext("2d");
  c.globalCompositeOperation = "lighter";
  for (const right of [false, true]) {
    c.save();
    if (right) {
      c.translate(3000, 0);
      c.scale(-1, 1);
    }
    const rgb = right ? "255,127,33" : "21,123,255";
    for (let i = 0; i < 146; i++) {
      const t = i / 145;
      const trail = new Path2D();
      trail.moveTo(-50, (right ? 410 : 170) + t * 760);
      trail.bezierCurveTo(
        390,
        (right ? 80 : 1410) + (right ? 480 : -570) * t,
        730,
        (right ? 1330 : 260) + (right ? -430 : 520) * t,
        1330,
        840 - t * 190,
      );
      const intensity =
        (0.13 + 0.44 * Math.sin(t * 3.14) ** 6) *
        (0.6 + 0.4 * Math.cos(i * 1.73));
      c.strokeStyle = "rgba(" + rgb + "," + intensity + ")";
      c.lineWidth = i % 11 === 0 ? 3 : 1.45;
      c.stroke(trail);
      if (i % 6 === 0) {
        c.lineWidth = 26;
        c.strokeStyle = "rgba(" + rgb + ",.014)";
        c.stroke(trail);
      }
    }
    c.restore();
  }
  host.append(surface);
}
