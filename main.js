import { setupStories } from "./stories";
import { setupDemo } from "./demo";
import { setupAnalytics } from "./analytics";
const $ = (s) => document.querySelector(s);
let zh = navigator.language.startsWith("zh");
try {
  if (localStorage.lang) zh = localStorage.lang.startsWith("zh");
} catch {
  // Use the browser language when local storage is blocked.
}
const checkout = import.meta.env.VITE_CHECKOUT_URL;
const reduce = matchMedia("(prefers-reduced-motion: reduce)");
const demo = setupDemo(reduce);
const stories = setupStories(reduce);
function translate() {
  const t = (en, cn) => (zh ? cn : en);
  document.documentElement.lang = t("en", "zh-CN");
  $("#language").textContent = t("中文", "EN");
  $("#tour").textContent = t("Demo", "操作演示");
  $("#workflow-link").textContent = t("Features", "功能一览");
  $("#people-link").textContent = t("Creators", "使用场景");
  $("#faq-link").textContent = t("FAQ", "常见问题");
  $("#tag").textContent = t("A home for visual ideas.", "灵感，尽收眼底。");
  $("#headline").textContent = t("Vangoah in action.", "实机演示");
  $(".back-to-top").setAttribute("aria-label", t("Back to top", "返回顶部"));
  $(".copyright").title = t("Model attribution and license", "模型来源与许可");
  document.title = t(
    "Vangoah — A visual library for Mac",
    "Vangoah — Mac 上的视觉素材库",
  );
  $(".scroll span").textContent = t("Watch the demo", "观看操作演示");
  $(".replay").title = t("Replay opening the MacBook", "重播开盖动画");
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
  demo.translate(t);
  stories.translate(t);
}
// Name groups keep native keyboard controls. The toggle handler also
// enforces single selection on older browsers without grouping support.
const answers = [...document.querySelectorAll("#faq details")];
for (const answer of answers) {
  answer.addEventListener("toggle", () => {
    if (answer.open)
      for (const other of answers) if (other !== answer) other.open = false;
  });
}
$("#language").onclick = () => {
  zh = !zh;
  try {
    localStorage.lang = zh ? "zh" : "en";
  } catch {
    // Switching language still works for this visit.
  }
  translate();
  schedule();
};
translate();
setupAnalytics();

const stage = $("#stage"),
  poster = stage.querySelector("img");
let update = () => {};
const intro = $(".intro"),
  pin = $(".pin"),
  title = $(".title"),
  cta = $(".hero-actions"),
  film = $(".demo");
function ramp(x, a, b) {
  const u = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return u * u * (3 - 2 * u);
}
function paint() {
  stories.paint();
  const rect = intro.getBoundingClientRect();
  const p = reduce.matches
    ? 0
    : Math.max(
        0,
        Math.min(1, -rect.top / Math.max(1, rect.height - pin.offsetHeight)),
      );
  const lift = ramp(p, 0, 0.24);
  title.style.opacity = 1 - lift;
  title.style.transform = `translateY(${-lift * 18}svh) scale(${1 + 0.08 * lift})`;
  cta.style.opacity = 1 - ramp(p, 0, 0.1);
  cta.inert = p > 0.08;
  const blend = reduce.matches ? 1 : ramp(p, 0.729, 0.792);
  stage.style.opacity = reduce.matches ? 1 : 1 - ramp(p, 0.77, 0.832);
  stage.style.visibility = p >= 0.835 ? "hidden" : "visible";
  stage.inert = p > 0.685;
  film.style.setProperty("--frame", blend);
  film.style.setProperty(
    "--controls",
    reduce.matches ? 1 : ramp(p, 0.875, 0.99),
  );
  film.inert = !reduce.matches && p < 0.974;
  demo.enable(!film.inert);
  if (rect.bottom > 0 && rect.top < innerHeight) update(p);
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
  .catch(() => {
    poster.src = "/story/device.webp";
    stage.classList.add("static");
  });
