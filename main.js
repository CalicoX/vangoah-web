import { board, loaded } from "./board";
const $ = (s) => document.querySelector(s);
let zh = (localStorage.lang || navigator.language).startsWith("zh"),
  active = 0;
const checkout = import.meta.env.VITE_CHECKOUT_URL;
const paths = [
  "M3 3h7v8H3zM14 3h7v5h-7zM3 15h7v6H3zM14 12h7v9h-7z",
  "M12 3a9 9 0 1 0 0 18c5 0-2-7 4-7 9 0 5-11-4-11ZM7 11h1m2-4h1m4 1h1",
  "M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6",
  "M3 7h3m5 0h10M3 17h10m5 0h3M6 5h5v4H6zM13 15h5v4h-5z",
];
const model = import("./mac");
let show = () => {},
  boards = [];
function choose(i) {
  active = i;
  document
    .querySelectorAll("#switches button")
    .forEach((b, j) => b.setAttribute("aria-pressed", j === i));
  show(i);
}
function translate() {
  const t = (en, cn) => (zh ? cn : en);
  document.documentElement.lang = t("en", "zh-CN");
  $("#language").textContent = t("中文", "EN");
  $("nav a").textContent = t("Overview", "概览");
  $("nav a:nth-child(2)").textContent = t("Features", "功能");
  $("nav a:last-child").textContent = t("FAQ", "常见问题");
  $("#tag").textContent = t(
    "A visual library for your Mac.",
    "把灵感收进 Mac 上的视觉素材库。",
  );
  $("#features h2").textContent = t(
    "From reference to moodboard.",
    "从一张参考图，到一整面灵感墙。",
  );
  $("#hint").textContent = $(".flat")
    ? ""
    : t("↔  Drag to rotate", "↔  拖动旋转");
  $("header .get").textContent = t("Get Vangoah ↗", "获取 Vangoah ↗");
  const release = $("#release .get");
  if (checkout) {
    release.href = checkout;
    $("header .get").href = checkout;
    release.textContent = t("Buy Vangoah ↗", "购买 Vangoah ↗");
  } else {
    release.href = "https://2789021072752.gumroad.com/";
    release.textContent = t(
      "Coming soon · Visit our Gumroad ↗",
      "即将发售 · 前往 Gumroad 店铺 ↗",
    );
  }
  const names = t(
    ["Library", "Color", "Preview", "Edit"],
    ["素材库", "颜色", "预览", "编辑"],
  );
  const titles = t(
    [
      "Keep the source close",
      "Find that shade",
      "See the whole frame",
      "Try another look",
    ],
    [
      "收藏时，留下出处",
      "按记忆中的颜色找图",
      "按下空格，看清细节",
      "试试另一种色调",
    ],
  );
  const copy = t(
    [
      "Save images and videos from your browser. Keep source links, notes and tags beside each reference.",
      "Pick a swatch or paste a HEX code. Widen the range to discover nearby colors across your library.",
      "Press Space to bring one image forward. Pinch to zoom and drag to inspect the details.",
      "Apply a LUT, adjust the colors and save a version. Your original stays in the library.",
    ],
    [
      "从浏览器收藏图片和视频，为每份素材保留来源链接、笔记和标签。",
      "选择色块或输入 HEX 色值，放宽匹配范围，看看图库里还有哪些相近的颜色。",
      "按下空格让图片浮到眼前，双指缩放，拖动查看局部。",
      "套用 LUT，调整色彩并保存版本，随时都能回到原图。",
    ],
  );
  $("#switches").replaceChildren();
  $("#cards").replaceChildren();
  names.forEach((name, i) => {
    const b = document.createElement("button");
    b.innerHTML =
      '<svg viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round" fill="none"><path d="' +
      paths[i] +
      '"/></svg>' +
      name;
    b.onclick = () => choose(i);
    $("#switches").append(b);
    const a = document.createElement("article");
    a.innerHTML = "<button>" + titles[i] + " ↗</button><p>" + copy[i] + "</p>";
    if (boards[i]) {
      const img = new Image();
      img.alt = name;
      img.src = boards[i].toDataURL("image/webp", 0.85);
      a.append(img);
    }
    a.onclick = () => {
      choose(i);
      $("#home").scrollIntoView();
      b.focus({ preventScroll: true });
    };
    $("#cards").append(a);
  });
  choose(active);
  const questions = t(
    [
      [
        "What do I need to run Vangoah?",
        "A Mac running macOS 13 Ventura or later.",
      ],
      [
        "Where are my files stored?",
        "Choose a location for your .vangoah library. Imported media is copied into that package, so removing a copy leaves the original file alone.",
      ],
      [
        "Can I save videos too?",
        "Yes. Collect images and videos with the browser extension, then play clips directly in Vangoah.",
      ],
    ],
    [
      ["支持哪些系统？", "支持 macOS 13 Ventura 及以上版本。"],
      [
        "文件存放在哪里？",
        "你可以自己选择 .vangoah 资料库的位置。导入时素材会复制进资料库，删除库内副本不会影响原文件。",
      ],
      [
        "能收藏视频吗？",
        "可以。用浏览器扩展收藏图片和视频，直接在 Vangoah 里播放视频。",
      ],
    ],
  );
  $("#faq div").innerHTML = questions
    .map(
      ([q, a]) =>
        "<details><summary>" + q + "</summary><p>" + a + "</p></details>",
    )
    .join("");
}
$("#language").onclick = () => {
  zh = !zh;
  localStorage.lang = zh ? "zh" : "en";
  translate();
};
translate();
loaded.then(async () => {
  boards = [0, 1, 2, 3].map(board);
  const stage = $("#stage");
  try {
    show = (await model).mount(stage, boards);
  } catch {
    show = (i) => {
      boards[i].className = "flat";
      stage.replaceChildren(boards[i]);
    };
    show(active);
  }
  translate();
});
