// Resting frames of the native Cover Flow recording, followed by Space preview.
const stops = [0.15, 1.16, 2.02, 2.87, 3.71, 4.65, 5.94];
const last = stops.length - 1;
const duration = 6.08;
const poster = (i) =>
  i ? "/story/cover-" + i + ".webp" : "/story/browse.webp";
const nearest = (time) =>
  stops.reduce(
    (m, v, i) => (Math.abs(time - v) < Math.abs(time - stops[m]) ? i : m),
    0,
  );
export function setupReel(reduce) {
  const section = document.querySelector(".browse");
  const $ = (s) => section.querySelector(s);
  const video = $(".reel"),
    slider = $(".shuttle"),
    preview = $(".space"),
    prev = $(".prev-cover"),
    next = $(".next-cover");
  let time = 0,
    index = 0,
    t,
    requested = false,
    failed = false,
    animator,
    target,
    previous = -1;
  let active = false;
  // Only seek once per decoded frame. During a fast fling the most recent
  // position replaces the pending target instead of building a seek queue.
  function seek() {
    if (failed || video.readyState < 1 || video.seeking) return;
    if (Math.abs(video.currentTime - time) > 0.014) video.currentTime = time;
  }
  function requestClip() {
    if (requested) return;
    requested = true;
    video.preload = "auto";
    video.load();
  }
  video.onloadedmetadata = video.onseeked = seek;
  video.onerror = () => {
    failed = true;
    video.poster = poster(index);
  };
  new IntersectionObserver(
    ([entry], observer) => {
      if (entry.isIntersecting && !reduce.matches) {
        requestClip();
        observer.disconnect();
      }
    },
    { rootMargin: "760px" },
  ).observe(section);
  function label() {
    const open = index === last;
    const caption = open ? t("Back", "返回") : t("Preview", "预览");
    preview.querySelector("span").textContent = caption;
    preview.setAttribute("aria-pressed", open);
    slider.setAttribute(
      "aria-valuetext",
      open
        ? t("Moraine Lake preview", "梦莲湖预览")
        : t(
            "Photo " + (index + 1) + " of 6",
            "第 " + (index + 1) + " 张，共 6 张",
          ),
    );
    prev.disabled = index === 0;
    next.disabled = open;
    if (failed) video.poster = poster(index);
  }
  function render(value) {
    time = Math.max(0, Math.min(duration, value));
    const i = nearest(time);
    if (i !== index) {
      index = i;
      label();
    }
    slider.value = Math.round((1000 * time) / duration);
    section.style.setProperty("--turn", time / duration);
    seek();
  }
  function stop() {
    cancelAnimationFrame(animator);
    target = undefined;
  }
  function go(to) {
    if (to < 0 || to > last) return;
    stop();
    requestClip();
    if (reduce.matches || failed) return render(stops[to]);
    target = to;
    const start = performance.now(),
      from = time,
      delta = stops[to] - time;
    const ms = Math.max(340, Math.min(1180, Math.abs(delta) * 435));
    function tick(now) {
      const q = Math.min(1, (now - start) / ms);
      render(from + delta * q * q * (3 - 2 * q));
      if (q < 1) animator = requestAnimationFrame(tick);
      else target = undefined;
    }
    animator = requestAnimationFrame(tick);
  }
  function step(direction) {
    go((target ?? index) + direction);
  }
  function toggle() {
    go((target ?? index) === last ? last - 1 : last);
  }
  prev.onclick = () => step(-1);
  next.onclick = () => step(1);
  preview.onclick = toggle;
  slider.oninput = () => {
    stop();
    requestClip();
    const value = (slider.valueAsNumber / 1000) * duration;
    render(reduce.matches ? stops[nearest(value)] : value);
  };
  slider.onchange = () => go(nearest(time));
  document.addEventListener("keydown", (event) => {
    if (
      event.defaultPrevented ||
      event.altKey ||
      event.metaKey ||
      event.ctrlKey ||
      document.querySelector("dialog[open],.cinema.big") ||
      document.fullscreenElement
    )
      return;
    if (
      !section.contains(event.target) &&
      !(active && event.target === document.body)
    )
      return;
    if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
      event.preventDefault();
      step(event.key === "ArrowLeft" ? -1 : 1);
    } else if (event.key === " " && event.target.tagName !== "BUTTON") {
      event.preventDefault();
      if (!event.repeat) toggle();
    }
  });
  return {
    translate(translate) {
      t = translate;
      prev.title = t("Previous photo", "上一张");
      next.title = t("Next photo", "下一张");
      label();
    },
    paint(progress, visible) {
      active = visible;
      if (reduce.matches || progress === previous) return;
      if (progress > 0) requestClip();
      previous = progress;
      stop();
      render(progress * duration);
    },
  };
}
