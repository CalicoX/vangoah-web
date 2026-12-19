import { illuminate } from "./light";
const $ = (s) => document.querySelector(s);
let zh = (localStorage.lang || navigator.language).startsWith("zh");
const checkout = import.meta.env.VITE_CHECKOUT_URL;
const screens = ["library", "flow", "preview", "edit"];
const reduce = matchMedia("(prefers-reduced-motion: reduce)");
const chapters = screens.map((name, i) => {
  const el = document.createElement("section");
  el.className = "chapter " + name;
  el.innerHTML =
    '<div class="pin"><div class="words"><b></b><h2></h2><p></p></div><figure><img src="/screens/' +
    name +
    '.webp" alt=""></figure></div>';
  $("#features").append(el);
  return el;
});
function translate() {
  const t = (en, cn) => (zh ? cn : en);
  document.documentElement.lang = t("en", "zh-CN");
  $("#language").textContent = t("中文", "EN");
  $("#tour").textContent = t("Explore", "探索");
  $("#tag").textContent = t(
    "A home for visual ideas on Mac.",
    "在 Mac 上，收藏你的灵感。",
  );
  $(".scroll span").textContent = t("Scroll to explore", "向下滚动，开始探索");
  $("header .get").textContent = t("Get Vangoah", "获取 Vangoah");
  const release = $("#release .get");
  if (checkout) {
    release.href = checkout;
    $("header .get").href = checkout;
    release.textContent = t("Buy Vangoah", "购买 Vangoah");
  } else {
    release.href = "https://2789021072752.gumroad.com/";
    release.textContent = t(
      "Coming soon · Visit our Gumroad ↗",
      "即将发售 · 前往 Gumroad 店铺 ↗",
    );
  }
  const labels = t(
    ["Library", "Cover Flow", "Space preview", "Image editor"],
    ["素材库", "Cover Flow", "空格预览", "图像编辑"],
  );
  const titles = t(
    [
      "A wall of references.",
      "Flip through a collection.",
      "Give it some Space.",
      "Find the right light.",
    ],
    [
      "一眼看遍收藏。",
      "像翻唱片一样翻图。",
      "轻按空格，聚焦一张。",
      "让光线，恰到好处。",
    ],
  );
  const copy = t(
    [
      "Save images and videos from the web. Keep the source, notes and tags together in a library on your Mac.",
      "Browse one image at a time, with the rest of your collection still in view.",
      "Press the space bar to bring a reference forward. Pinch to zoom and drag to inspect the details.",
      "Adjust exposure, shadows and color. Save a new version and return to the original whenever you like.",
    ],
    [
      "从浏览器收藏图片和视频，把来源、笔记和标签一起保存在本地资料库。",
      "把一张图放到眼前。左右翻动时，相邻的画面依然留在视野里。",
      "按下空格键，让选中的图片来到眼前。双指放大，拖动查看每一处细节。",
      "微调曝光、阴影和色温。保存新版本，也可以随时回到原图。",
    ],
  );
  chapters.forEach((el, i) => {
    el.querySelector("b").textContent = labels[i];
    el.querySelector("h2").textContent = titles[i];
    el.querySelector("p").textContent = copy[i];
    el.querySelector("img").alt = "Vangoah · " + labels[i];
  });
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
  schedule();
};
translate();
illuminate($(".light"));
const stage = $("#stage"),
  poster = stage.querySelector("img");
let update = () => {};
const ease = (x) => {
  x = Math.min(1, Math.max(0, x));
  return x * x * (3 - 2 * x);
};
function paint() {
  const h = innerHeight,
    compact = innerWidth < 760;
  const intro = $(".intro").getBoundingClientRect();
  const p =
    reduce.matches || intro.height <= h
      ? 0
      : ease(-intro.top / (intro.height - h));
  $(".title").style.cssText =
    "opacity:" +
    (1 - ease(p * 2)) +
    ";transform:translateY(" +
    -p * 30 +
    "vh) scale(" +
    (1 + p * 0.45) +
    ")";
  $(".scroll").style.opacity = 1 - ease(p * 4);
  $(".light").style.opacity = (1 - p) ** 2;
  $(".light").style.transform =
    "scale(" + (1 + p * 0.65) + ") rotate(" + -p * 12 + "deg)";
  stage.style.transform =
    "translateY(" +
    -p * 8 +
    "svh) scale(" +
    (1 + p * (compact ? 0.05 : 0.26)) +
    ")";
  stage.style.maskImage =
    "linear-gradient(black " +
    (100 - p * 16) +
    "%,rgba(0,0,0," +
    (1 - p) +
    ") 100%)";
  update(p);
  chapters.forEach((el, i) => {
    const r = el.getBoundingClientRect();
    if (r.top > h || r.bottom < 0) return;
    const a = reduce.matches ? 1 : ease((h - r.top) / (0.94 * h));
    const b =
      reduce.matches || r.height <= h ? 0 : ease(-r.top / (r.height - h));
    const words = el.querySelector(".words"),
      figure = el.querySelector("figure");
    words.style.cssText =
      "opacity:" +
      ease(a * 1.35) +
      ";transform:translateY(" +
      ((1 - a) * 65 - b * 16) +
      "px)";
    const start = i % 2 ? -1 : 1;
    figure.style.transform =
      "perspective(1600px) translate3d(" +
      start * (1 - a) * 16 +
      "%, " +
      (1 - a) * 14 +
      "%,0) rotateY(" +
      start * (1 - a) * 22 +
      "deg) scale(" +
      (0.79 + 0.21 * a) +
      ")";
    if (i === 1)
      figure.style.transform =
        "perspective(1500px) translateX(" +
        (a - 1) * 24 +
        "%) rotateY(" +
        ((1 - a) * -35 + b * 9) +
        "deg)";
    if (i === 2) figure.style.transform = "scale(" + (0.58 + a * 0.42) + ")";
    if (i === 3)
      figure.style.transform =
        "perspective(1400px) translateY(" +
        (1 - a) * 25 +
        "%) rotateX(" +
        (1 - a) * 23 +
        "deg)";
    const zoom = compact ? [1.45, 1.3, 1.21, 1.45] : [1.29, 1.21, 1.22, 1.38];
    figure.firstChild.style.transform =
      "scale(" + (1 + b * (zoom[i] - 1)) + ")";
  });
}
let pending = false;
function schedule() {
  if (!pending) {
    pending = true;
    requestAnimationFrame(() => {
      pending = false;
      paint();
    });
  }
}
for (const event of ["scroll", "resize"])
  addEventListener(event, schedule, { passive: true });
reduce.addEventListener("change", schedule);
paint();
Promise.all([import("./mac"), poster.decode()])
  .then(([module]) => {
    return module.mount(stage, poster).then((fn) => {
      update = fn;
      paint();
    });
  })
  .catch(() => stage.classList.add("static"));
