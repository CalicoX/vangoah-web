const photos = Array.from({ length: 20 }, (_, i) => {
  const img = new Image();
  img.src = "/art/" + i + ".jpg";
  return img;
});
export const loaded = Promise.all(photos.map((img) => img.decode()));
export function board(mode) {
  const el = document.createElement("canvas");
  el.width = 1600;
  el.height = 1000;
  const c = el.getContext("2d");
  function box(x, y, w, h, color, r = 0) {
    c.fillStyle = color;
    c.beginPath();
    c.roundRect(x, y, w, h, r);
    c.fill();
  }
  function label(t, x, y, size = 21, color = "#373738", weight = 500) {
    c.fillStyle = color;
    c.font = weight + " " + size + "px Arial";
    c.fillText(t, x, y);
  }
  function card(i, x, y, w, h) {
    c.save();
    box(x, y, w, h, "#eee", 10);
    c.clip();
    if (i === "sun") {
      box(x, y, w, h, "#ff5621");
      for (let j = 0; j < 15; j++) {
        c.beginPath();
        c.ellipse(
          x + w / 2,
          y + h * 0.43,
          w * 0.42,
          h * (0.34 - j * 0.022),
          j * 0.11,
          0,
          Math.PI * 2,
        );
        c.strokeStyle = "#171510";
        c.lineWidth = 3;
        c.stroke();
      }
      label("Orbit®", x + 12, y + h - 22, w * 0.23, "#141414", 700);
    } else if (i === "blue") {
      box(x, y, w, h, "#233df0");
      c.translate(x + w / 2, y + h * 0.51);
      for (let j = 0; j < 12; j++) {
        box(-w * 0.092, -h * 0.43, w * 0.184, h * 0.43, "#f4f1dd", w * 0.09);
        c.rotate(Math.PI / 6);
      }
    } else {
      const a = photos[i],
        s = Math.max(w / a.width, h / a.height);
      c.drawImage(
        a,
        x + (w - a.width * s) / 2,
        y + (h - a.height * s) / 2,
        a.width * s,
        a.height * s,
      );
    }
    c.restore();
  }
  box(0, 0, 1600, 1000, "#fff");
  box(0, 0, 252, 1000, "#f2f2f3");
  ["#ff5e55", "#ffbb2e", "#28c840"].forEach((v, i) =>
    box(26 + i * 29, 31, 19, 19, v, 10),
  );
  label("My Library", 25, 128, 26, "#151516", 700);
  box(12, 158, 228, 46, "#dfe5f9", 10);
  [
    "▦    All Items",
    "♡    Liked",
    "◷    Recent",
    "♧    Trash",
    "",
    "Folders",
    "▱    Studio",
    "▱    Travel",
    "▱    Objects",
    "▱    Posters",
    "",
    "Tags",
    "●    Editorial",
    "●    Summer",
    "●    Identity",
  ].forEach((v, i) =>
    label(
      v,
      28,
      189 + i * 50,
      21,
      i === 0
        ? "#315adc"
        : i > 11
          ? ["#ea6142", "#509580", "#4253d8"][i - 12]
          : "#424244",
      i === 5 || i === 11 ? 700 : 500,
    ),
  );
  label("‹    ›", 280, 55, 35);
  label(mode === 1 ? "Color search" : "All Items", 380, 55, 26, "#191919", 700);
  label("＋     ◉     ▦     ≡", 1040, 54, 26);
  box(1260, 21, 312, 46, "#f2f2f3", 15);
  label("⌕    Search", 1280, 52, 21, "#898989");
  if (mode === 1) {
    const colors = [
      "#ed4a3d",
      "#ff8a30",
      "#ffce3b",
      "#7ac246",
      "#15ba99",
      "#16bcea",
      "#3260ef",
      "#744aed",
      "#fa65b4",
      "#282828",
    ];
    colors.forEach((v, i) => box(280 + i * 65, 102, 50, 50, v, 25));
    label("Blue   /   #3260EF    ✓", 980, 137, 26, "#3260ef");
  }
  const cols =
    mode === 1
      ? [
          [19, 8, 3],
          [13, "blue", 2],
          [8, 14, 11],
          [2, 3, 19],
          [14, 11, 13],
        ]
      : [
          [6, 1, 13, 7],
          [3, "sun", 17, 10],
          ["blue", 19, 4, 11],
          [5, 8, 12, 18],
          [16, 2, 14, 9],
        ];
  cols.forEach((col, k) => {
    let y = mode === 1 ? 182 : 90;
    col.forEach((id, j) => {
      const h = [
        [335, 264, 340, 230],
        [233, 344, 248, 235],
        [306, 335, 250, 200],
        [253, 345, 244, 300],
        [350, 261, 300, 250],
      ][k][j];
      card(id, 272 + 263 * k, y, 249, h);
      y += h + 14;
    });
  });
  if (mode >= 2) {
    box(0, 0, 1600, 1000, "#121316f5");
    label(
      mode === 2 ? "Space preview" : "Edit image",
      54,
      62,
      26,
      "white",
      600,
    );
    label("×", 1530, 62, 32, "white");
    if (mode === 2) {
      card(3, 192, 98, 1216, 794);
      label("‹      2 / 20      ›", 714, 957, 24, "white");
    } else {
      c.filter = "saturate(1.4) contrast(1.1)";
      card(13, 50, 112, 1080, 780);
      c.filter = "none";
      label("Adjustments", 1190, 158, 32, "white", 600);
      [
        "Exposure",
        "Contrast",
        "Highlights",
        "Shadows",
        "Saturation",
        "Warmth",
      ].forEach((t, i) => {
        let y = 247 + i * 100;
        label(t, 1190, y, 24, "white");
        box(1190, y + 27, 340, 6, "#666", 3);
        box(1190, y + 20, [175, 220, 150, 125, 264, 120][i], 20, "#628eff", 10);
      });
      box(1190, 823, 340, 65, "#3674ee", 18);
      label("Save", 1330, 866, 25, "white");
    }
  }
  return el;
}
