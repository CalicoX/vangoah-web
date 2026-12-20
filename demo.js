// Click positions in the recorded 1240 × 775 pt macOS window.
// A fourth value marks a drag, or a move without a click.
const points = [
  [0, 618, 555, "move"],
  [1, 776, 742],
  [2.96, 750, 742],
  [4.9, 878, 742],
  [7.63, 864, 742],
  [10.16, 1012, 182],
  [12.03, 578, 744],
  [13.26, 502, 744],
  [14.26, 1200, 387],
  [15.87, 294, 387],
  [17.29, 954, 744],
  [18.95, 1068, 325],
  [19.88, 1150, 325, "drag"],
  [20.55, 1150, 325],
  [21.48, 1020, 325, "drag"],
  [22.15, 1020, 325],
  [23.1, 1068, 325, "drag"],
  [25.6, 1214, 26],
  [27.2, 738, 380],
  [28.97, 945, 33],
  [32.27, 1022, 295],
  [33.34, 1010, 310],
  [34.44, 1018, 300],
  [35.5, 1016, 289],
  [36.57, 965, 33],
];
const chapters = [0, 4.08, 9.18, 16.54, 28.1];
const chapterNames = ["layout", "shuffle", "preview", "edit", "cover_flow"];
const stills = ["start", "library", "preview", "edit", "flow"];
function positionCursor(cursor, time) {
  const i = points.findLastIndex(([at]) => at <= time);
  const [start, x, y, kind] = points[i];
  const [end, nx, ny, next] = points[i + 1] || [Infinity, x, y];
  const drag = next === "drag";
  const duration = Math.min(end - start, drag ? 1 : 0.8);
  const fraction = Math.max(0, 1 - (end - time) / duration);
  const p = drag ? fraction : fraction * fraction * (3 - 2 * fraction);
  cursor.style.left = ((x + (nx - x) * p - 2) / 1240) * 100 + "%";
  cursor.style.top = ((y + (ny - y) * p - 2) / 775) * 100 + "%";
  const age = time - start;
  cursor.style.setProperty("--ring", kind ? 1 : Math.min(1, age / 0.42));
  cursor.style.setProperty("--press", drag || (!kind && age < 0.14) ? 0.8 : 1);
}

// Hotspots play just the requested native action, then hold the settled frame.
function actionAt(time, x, y) {
  const near = (a, b, w = 30, h = 30) =>
    Math.abs(a - x) < w && Math.abs(b - y) < h;
  if (time >= 17.3 && time < 25.63) {
    if (near(1214, 26)) return [25.45, 26.4];
    if (near(1068, 325, 150)) return [18.65, 23.8];
  } else if (time >= 10.17 && time < 27.23) {
    if (near(954, 744)) return [17.14, 18.25];
    if (near(578, 744)) return [11.88, 12.75];
    if (near(502, 744)) return [13.16, 13.8];
    if (near(1200, 387)) return [14.12, 15.03];
    if (near(294, 387)) return [15.65, 16.4];
    if (near(747, 355, 420, 290)) return [27.04, 27.9];
  } else if (time >= 28.98 && time < 36.62) {
    if (near(965, 33)) return [36.43, 37.5];
    if (near(1030, 310, 85, 170)) {
      const next = [32.27, 33.34, 34.44, 35.5].find((at) => at > time) ?? 32.27;
      return [next - 0.12, next + 0.74];
    }
  } else {
    if (near(945, 33)) return [28.84, 30.55];
    if (time >= 4.92 && time < 7.65) {
      if (near(864, 742)) return [7.5, 8.8];
    } else {
      if (near(877, 742)) return [4.76, 6.3];
      if (near(755, 742, 62))
        return time >= 1 && time < 2.98 ? [2.78, 4] : [0.84, 2.14];
      if (near(940, 140, 90, 60) && !(time >= 1 && time < 2.98))
        return [10, 11.4];
    }
  }
}

export function setupDemo(reduce) {
  const $ = (s) => document.querySelector(s);
  const cinema = $(".cinema"),
    stage = $(".showcase"),
    video = $(".showcase video"),
    cursor = $(".showcase .cursor");
  const play = $(".playback"),
    expand = $(".expand");
  let active = -1,
    visible = false,
    enabled = false,
    playing = !reduce.matches,
    stopAt = Infinity,
    frame;
  let content,
    t,
    failed = false;
  const buttons = chapters.map((at, i) => {
    const button = document.createElement("button");
    button.dataset.chapter = chapterNames[i];
    button.onclick = () => {
      if (failed) {
        select(i);
        return;
      }
      start(at);
    };
    $(".modes").append(button);
    return button;
  });
  function select(i) {
    active = i;
    buttons.forEach((button, j) =>
      button.setAttribute("aria-pressed", i === j),
    );
    $(".caption h3").textContent = content[i][1];
    $("#action").textContent = content[i][2];
    stage.style.touchAction = i === 3 ? "pan-y" : "auto";
    if (failed) video.poster = "/screens/" + stills[i] + ".webp";
  }
  function render() {
    const time = video.currentTime;
    const i = chapters.findLastIndex((at) => time >= at);
    if (!failed && i !== active) select(i);
    if (playing && time >= stopAt) {
      playing = false;
      sync();
      return;
    }
    cursor.hidden = !playing || video.seeking || failed;
    if (!cursor.hidden) positionCursor(cursor, time);
    if (!video.paused) frame = requestAnimationFrame(render);
  }
  function sync() {
    cancelAnimationFrame(frame);
    const label = playing
      ? t("Pause demo", "暂停演示")
      : t("Play demo", "播放演示");
    play.setAttribute("aria-label", label);
    play.title = label;
    play
      .querySelector("path")
      .setAttribute(
        "d",
        playing ? "M5 4h5v16H5zM14 4h5v16h-5z" : "M6 3v18l15-9z",
      );
    if (playing && enabled && visible && !document.hidden && !failed) {
      video.play().catch((error) => {
        if (error.name !== "AbortError" && playing && visible) {
          playing = false;
          sync();
        }
      });
    } else video.pause();
    render();
  }
  function start(at, end = Infinity) {
    video.currentTime = at;
    stopAt = end;
    playing = true;
    sync();
  }
  function toggle() {
    if (video.ended) return start(0);
    playing = !playing;
    if (playing) stopAt = Infinity;
    sync();
  }
  function pointer(e) {
    const r = stage.getBoundingClientRect();
    return actionAt(
      video.currentTime,
      ((e.clientX - r.left) * 1240) / r.width,
      ((e.clientY - r.top) * 775) / r.height,
    );
  }
  // Scrub the recorded exposure sweep so the native histogram, slider and
  // photo always reflect the same frame. The sweep runs from +1.10 to -0.65.
  let sliding = false;
  let dragged = false;
  stage.onpointerdown = (e) => {
    dragged = false;
    if (failed || !e.isPrimary || e.button !== 0 || pointer(e)?.[0] !== 18.65)
      return;
    sliding = true;
    stage.setPointerCapture(e.pointerId);
    playing = false;
    sync();
  };
  stage.onpointermove = (e) => {
    if (sliding && e.isPrimary && stage.hasPointerCapture(e.pointerId)) {
      const rect = stage.getBoundingClientRect();
      const x = ((e.clientX - rect.left) * 1240) / rect.width;
      const fraction = Math.max(0, Math.min(1, (1150 - x) / 130));
      video.currentTime = 20.56 + fraction * 0.92;
      dragged = true;
    }
    stage.style.cursor = pointer(e) ? "pointer" : "default";
  };
  stage.onlostpointercapture = () => {
    sliding = false;
  };
  stage.onclick = (e) => {
    if (dragged || failed) return;
    const range = pointer(e);
    if (range) start(...range);
    else toggle();
  };
  play.onclick = toggle;
  function enlarged() {
    return (
      document.fullscreenElement === cinema || cinema.classList.contains("big")
    );
  }
  function updateExpand() {
    expand.title = enlarged()
      ? t("Exit full screen", "退出全屏")
      : t("Full screen", "全屏观看");
    expand.setAttribute("aria-label", expand.title);
  }
  expand.onclick = async () => {
    if (document.fullscreenElement === cinema) await document.exitFullscreen();
    else if (cinema.classList.contains("big")) cinema.classList.remove("big");
    else if (cinema.requestFullscreen)
      await cinema.requestFullscreen().catch(() => cinema.classList.add("big"));
    else cinema.classList.add("big");
    updateExpand();
  };
  document.addEventListener("fullscreenchange", updateExpand);
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && cinema.classList.contains("big")) expand.click();
    if (!cinema.contains(e.target)) return;
    if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
      e.preventDefault();
      buttons[
        (active + (e.key === "ArrowRight" ? 1 : -1) + chapters.length) %
          chapters.length
      ].click();
    } else if (e.target === stage && e.key === " " && !failed) {
      e.preventDefault();
      if (video.currentTime < 10.16) start(10, 11.4);
      else if (video.currentTime < 17.3) start(27, 27.95);
      else toggle();
    }
  });
  video.onended = () => {
    playing = false;
    sync();
  };
  video.onerror = () => {
    failed = true;
    playing = false;
    play.hidden = true;
    sync();
    select(active);
  };
  video.onplaying = () => {
    cancelAnimationFrame(frame);
    render();
  };
  new IntersectionObserver(
    ([entry]) => {
      visible = entry.intersectionRatio >= 0.45;
      sync();
    },
    { threshold: 0.45 },
  ).observe(stage);
  document.addEventListener("visibilitychange", sync);
  reduce.addEventListener("change", () => {
    if (reduce.matches) {
      playing = false;
      sync();
    }
  });
  return {
    enable(value) {
      if (enabled === value) return;
      enabled = value;
      sync();
    },
    translate(translate) {
      t = translate;
      content = t(
        [
          [
            "Layout",
            "Change the grid.",
            "Click the column slider to switch between five and seven columns.",
          ],
          [
            "Shuffle",
            "Rediscover your library.",
            "Shuffle picks ten references from this collection of twenty. Clear the selection to bring them all back.",
          ],
          [
            "Preview",
            "One photo in focus.",
            "Use Space to preview the lake, zoom in and flip to the next image.",
          ],
          [
            "Edit",
            "Find the right light.",
            "Drag the exposure slider to see how the shadows and sky change.",
          ],
          [
            "Cover Flow",
            "Flip through the collection.",
            "Click the next cover to bring it forward. The images on either side stay in view.",
          ],
        ],
        [
          [
            "重排",
            "从五列到七列。",
            "点底部的列数滑块，看照片按原比例重新排列。",
          ],
          [
            "随机",
            "重新发现旧收藏。",
            "从 20 张素材里随机抽取 10 张，清除筛选就能回到完整素材库。",
          ],
          [
            "预览",
            "按下空格，聚焦一张。",
            "放大湖面的细节，再用左右箭头翻看相邻的照片。",
          ],
          [
            "编辑",
            "光线，恰到好处。",
            "拖动曝光滑块，观察暗部和天空的细节如何变化。",
          ],
          [
            "Cover Flow",
            "像翻唱片一样翻图。",
            "点右侧的封面，让它来到中央。相邻的画面依然留在视野里。",
          ],
        ],
      );
      buttons.forEach((button, i) => (button.textContent = content[i][0]));
      select(Math.max(active, 0));
      updateExpand();
      sync();
    },
  };
}
