// Keep the clip inside the photographed machine paused while away from it.
export function setupCreators(reduce) {
  const creators = document.querySelector(".creators");
  const portrait = creators.querySelector(".night-portrait");
  const cases = creators.querySelector(".use-cases");
  const first = creators.querySelector(".creative");
  const second = creators.querySelector(".photographer");
  const button = creators.querySelector(".case-film");
  const film = button.querySelector("video");
  const symbol = button.querySelector("path");
  let visible = false,
    auto = !reduce.matches,
    t;
  function label() {
    const paused = film.paused;
    button.title = paused
      ? t("Play Cover Flow", "播放翻图演示")
      : t("Pause Cover Flow", "暂停翻图演示");
    button.setAttribute("aria-label", button.title);
    button.setAttribute("aria-pressed", !paused);
    symbol.setAttribute(
      "d",
      paused ? "M6 4v16l13-8z" : "M5 4h5v16H5zM14 4h5v16h-5z",
    );
  }
  film.onpause = film.onplay = label;
  film.onended = () => {
    auto = false;
    label();
  };
  film.onerror = () => {
    button.onclick = () => document.querySelector("#browse").scrollIntoView();
    button.title = t("Go to Cover Flow", "查看翻图演示");
    button.setAttribute("aria-label", button.title);
  };
  function sync() {
    if (visible && auto && !document.hidden)
      film.play().catch(() => {
        auto = false;
        label();
      });
    else film.pause();
  }
  button.onclick = () => {
    auto = film.paused;
    visible = true;
    if (film.ended) film.currentTime = 0;
    sync();
  };
  new IntersectionObserver(
    ([entry]) => {
      visible = entry.intersectionRatio >= 0.4;
      sync();
    },
    { threshold: [0, 0.4] },
  ).observe(button);
  document.addEventListener("visibilitychange", sync);
  reduce.addEventListener("change", () => {
    auto = !reduce.matches;
    sync();
  });
  return {
    translate(translate) {
      t = translate;
      portrait.querySelector("img").alt = t(
        "On a night train, an art director reviews photos by the light of a laptop.",
        "夜间的列车上，艺术指导在电脑前查看照片。",
      );
      first.querySelector("img").alt = t(
        "Comparing color samples with a photograph of a wave.",
        "对着海浪照片比较几种蓝色色卡。",
      );
      first
        .querySelector("a")
        .setAttribute("aria-label", t("Try color search", "试试颜色筛选"));
      label();
    },
    paint(vh, ease) {
      const rect = creators.getBoundingClientRect();
      if (rect.top > vh * 1.2 || rect.bottom < 0) return;
      const light = portrait.getBoundingClientRect(),
        one = first.getBoundingClientRect(),
        two = second.getBoundingClientRect();
      const progress = 1 - light.top / vh;
      const offset = cases.clientWidth > first.offsetWidth * 1.5 ? 0.12 : 0;
      const write = (name, value) =>
        creators.style.setProperty(name, reduce.matches ? 1 : value);
      write("--reveal", ease(1 - rect.top / vh, 0.04, 0.57));
      write("--light", ease(progress, 0, 0.75));
      write("--drift", ease(progress, 0, 1 + light.height / vh));
      write("--hands", ease(1 - one.top / vh, -0.08, 0.49));
      write("--keyboard", ease(1 - two.top / vh, offset - 0.08, offset + 0.49));
    },
  };
}
