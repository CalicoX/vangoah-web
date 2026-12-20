import { setupCreators } from "./creators";
import { setupReel } from "./reel";
const $ = (selector) => document.querySelector(selector);
const all = (selector) => [...document.querySelectorAll(selector)];
const clamp = (n) => Math.min(1, Math.max(0, n));
const ease = (v, a, b) => {
  const p = clamp((v - a) / (b - a));
  return p * p * (3 - 2 * p);
};
const colors = [
  ["blue", "#007aff", 11, "Blue", "蓝色"],
  ["teal", "#00c7be", 7, "Teal", "青色"],
  ["red", "#ff3b30", 8, "Red", "红色"],
  ["amber", "#ff9500", 7, "Orange", "橙色"],
];
const src = (name) => "/story/" + name + ".webp";

function setupSave(reduce) {
  const wrap = $(".save-story"),
    sheet = $(".save-sheet"),
    panel = $(".inspector");
  const tabs = all(".save-tabs button");
  const arrow = $(".showcase .cursor").cloneNode(true);
  sheet.append(arrow);
  let selected = -1,
    target = 0,
    transition,
    manual = false,
    previous = -1,
    state = 0;
  function turn(value) {
    state = value;
    wrap.style.setProperty("--swap", value);
    const next = Number(value >= 0.5);
    if (selected === next) return;
    selected = next;
    tabs.forEach((tab, i) => tab.setAttribute("aria-pressed", i === selected));
    sheet.inert = $(".save-copy").inert = !!next;
    panel.inert = $(".info-copy").inert = !next;
    wrap.setAttribute(
      "aria-labelledby",
      next ? "info-heading" : "save-heading",
    );
  }
  function show(index, clicked = true) {
    manual = clicked;
    target = index;
    cancelAnimationFrame(transition);
    arrow.hidden = true;
    if (reduce.matches) return turn(index);
    const from = state,
      start = performance.now();
    function animate(now) {
      turn(from + (index - from) * ease(now - start, 0, 635));
      if (now - start < 635) transition = requestAnimationFrame(animate);
    }
    transition = requestAnimationFrame(animate);
  }
  tabs.forEach((tab, i) => (tab.onclick = () => show(i)));
  sheet.onclick = () => {
    tabs[1].focus({ preventScroll: true });
    show(1);
  };
  turn(0);
  return (progress, entrance, staticLayout, tide) => {
    // While pinned, the horizon rises behind the controls. During approach
    // and departure, it travels more slowly than the edge of the section.
    wrap.style.setProperty("--tide", (staticLayout ? 0 : tide) + "px");
    if (staticLayout) {
      arrow.hidden = true;
      return;
    }
    if (manual && (progress === 0 || progress === 1) && progress !== previous) {
      manual = false;
    }
    previous = progress;
    wrap.style.setProperty("--pan", 0.24 * entrance + 0.76 * progress);
    if (manual) return;
    // Settle completely even when the user stops halfway through the handoff.
    const next = progress > 0.465 ? 1 : progress < 0.395 ? 0 : target;
    if (next !== target) show(next, false);
    const approach = ease(progress, 0.06, 0.37);
    arrow.hidden = progress < 0.025 || progress > 0.465;
    if (!arrow.hidden) {
      arrow.style.left = 40 + 33 * approach + "%";
      arrow.style.top = 58 + 36 * approach + "%";
      arrow.style.opacity = ease(progress, 0.025, 0.13);
      arrow.style.setProperty(
        "--press",
        1 - 0.24 * Math.max(0, 1 - Math.abs(progress - 0.4) / 0.032),
      );
      arrow.style.setProperty(
        "--ring",
        progress < 0.4 ? 1 : clamp((progress - 0.4) / 0.12),
      );
    }
  };
}

function setupPalette(reduce) {
  const section = $(".palette"),
    frame = $(".color-window"),
    img = frame.querySelector("img");
  let picked = 0,
    t;
  const controls = colors.map(([, color], i) => {
    const btn = document.createElement("button");
    btn.style.setProperty("--chip", color);
    btn.onclick = () => {
      if (i === picked) return;
      picked = i;
      refresh();
    };
    $(".swatches").append(btn);
    return btn;
  });
  function refresh() {
    const [name, hex, count, en, zh] = colors[picked];
    section.style.setProperty("--hue", hex);
    controls.forEach((button, i) => {
      button.title = t(colors[i][3], colors[i][4]);
      button.setAttribute("aria-pressed", picked === i);
      button.setAttribute("aria-label", button.title);
    });
    $(".hits").textContent = t(
      en + " · " + count + " of 20 photos",
      zh + " · 20 张中匹配 " + count + " 张",
    );
    frame.setAttribute(
      "aria-label",
      t(
        "Enlarge " + en.toLowerCase() + " results",
        "放大查看" + zh + "筛选结果",
      ),
    );
    frame.dataset.src = name;
    if (img.getAttribute("src") !== src(name)) {
      img.src = src(name);
      if (!reduce.matches)
        img.animate(
          [
            { opacity: 0.4, transform: "scale(.97)" },
            { opacity: 1, transform: "scale(1)" },
          ],
          { duration: 410, easing: "cubic-bezier(.21,.61,.18,1)" },
        );
    }
  }
  return (translate) => {
    t = translate;
    refresh();
  };
}

function setupDialog() {
  const dialog = $(".detail"),
    close = $(".close-detail");
  const viewport = $(".detail-image"),
    zoom = viewport.querySelector("button"),
    img = viewport.querySelector("img");
  let t;
  function show(name) {
    const color = colors.find((c) => c[0] === name);
    const info = {
      board: [
        t("See more at a glance", "从五列到七列"),
        t(
          "Drag the slider on the lower toolbar to change the number of columns. Landscape shots stay wide and portrait shots stay tall. Press Space on a selected item for a larger preview.",
          "拖动底部工具栏里的列数滑块。排得密一点看整组照片的节奏，排得疏一点看单张构图。选中一张按空格，就能展开预览。",
        ),
      ],
      type: [
        t("Copy text from an image", "从海报中复制文字"),
        t(
          "Open the Inspector for an imported image. Once Vangoah recognizes the type on the Blue Hour poster, click Copy Text to paste the words into a note or brief.",
          "打开海报的素材信息面板。在「图片文字」里检查识别结果，点「复制文字」，就能把标题和副标题粘贴进笔记或设计简报。",
        ),
      ],
      similar: [
        t("Start with a mountain lake", "从一张湖景，找到另外三张"),
        t(
          "Select Moraine Lake and choose Find Similar. The original comes first, followed by three matches from the sample library. Click again to leave the results.",
          "选中梦莲湖照片，在信息面板点「查找相似」。原图排在最前，后面是这组样片中构图接近的三张山景。退出相似搜索，就能回到原来的排列。",
        ),
      ],
      random: [
        t("A fresh selection", "换一组参考"),
        t(
          "Use ⇧⌘S to shuffle the current collection. In this example, 10 of the 20 photos are shown. Clear the selection to see the whole collection again.",
          "按 ⇧⌘S 从当前收藏里随机抽取照片。演示中从 20 张素材里选出了 10 张。清除随机筛选后，全部照片都会回到画面里。",
        ),
      ],
      stars: [
        t("Keep the final picks in view", "从初选到定稿"),
        t(
          "Rate the first picks with four stars, then give the finalists five. Set a minimum of five stars to see just the three images that made the cut.",
          "初选时给候选图标上四星，定稿时把入选照片改成五星。把最低星级设为五星，这组样片就只剩最后选中的三张。",
        ),
      ],
      inspector: [
        t("A note for your next shoot", "把拍摄想法写在照片旁"),
        t(
          "Five stars, three tags and a note about soft morning light. The Inspector also lists the colors in Pacific.jpg. Use those colors to look for related images.",
          "给 Pacific.jpg 标上五星，加上「蓝调时刻」「海洋」「纹理」三个标签，再记下「低地平线、柔和的晨光、前景清晰」。下次找素材，还可以参考信息面板提取出的主色。",
        ),
      ],
      smart: [
        t("A folder that updates itself", "让新素材自己归类"),
        t(
          "Save a blue color filter as a Smart Folder. Blue hour shows the 11 photos that match today. New imports appear here when they match, without making an extra copy.",
          "把蓝色筛选条件存为智能文件夹「Blue hour」。现在有 11 张照片符合条件，之后导入的新素材只要匹配，也会出现在这里，无需再复制一份。",
        ),
      ],
      history: [
        t("Two versions of one photograph", "同一片湖，两个版本"),
        t(
          "Select History in the editor. The monochrome edit and the original sit side by side in the list. Choose Use next to the original to go back to the warm sunset.",
          "在编辑器里打开「历史记录」，就能看到黑白调色和原图两个版本。要找回日落时的暖光，点原图旁的「使用」即可。",
        ),
      ],
    };
    const [title, body] = color
      ? [
          t(color[3] + " in the collection", "素材库里的" + color[4]),
          t(
            color[2] +
              " of 20 photos match " +
              color[1].toUpperCase() +
              ". A photo may match more than one color. Try a second swatch to see which ones they share.",
            "这组样片中有 " +
              color[2] +
              " 张匹配 " +
              color[1].toUpperCase() +
              "。一张照片可能含有多种主色，换个颜色试试，看看哪些照片同时出现在两次结果里。",
          ),
        ]
      : info[name];
    $("#detail-title").textContent = title;
    dialog.querySelector("p").textContent = body;
    img.src = name === "board" ? "/screens/start.webp" : src(name);
    img.alt = title;
    viewport.classList.remove("zoomed");
    zoom.title = t("Zoom in", "放大原图");
    dialog.showModal();
    viewport.scrollTo(0, 0);
    close.focus({ preventScroll: true });
  }
  all(".still").forEach(
    (button) => (button.onclick = () => show(button.dataset.src)),
  );
  $(".smart").onclick = () => show("smart");
  zoom.onclick = (e) => {
    const r = img.getBoundingClientRect();
    const x = e.detail ? (e.clientX - r.left) / r.width : 0.5,
      y = e.detail ? (e.clientY - r.top) / r.height : 0.5;
    const enlarged = viewport.classList.toggle("zoomed");
    zoom.title = enlarged ? t("Zoom out", "缩小") : t("Zoom in", "放大原图");
    viewport.scrollTo(
      x * img.clientWidth - viewport.clientWidth / 2,
      y * img.clientHeight - viewport.clientHeight / 2,
    );
  };
  close.onclick = () => dialog.close();
  dialog.onclick = (e) => {
    if (e.target !== dialog) return;
    const rect = dialog.getBoundingClientRect();
    if (
      e.clientX < rect.left ||
      e.clientX > rect.right ||
      e.clientY < rect.top ||
      e.clientY > rect.bottom
    )
      dialog.close();
  };
  return (translate) => {
    t = translate;
    close.title = t("Close", "关闭");
    $(".save-sheet").setAttribute(
      "aria-label",
      t("Show the saved photo in Vangoah", "在 Vangoah 中查看收藏的照片"),
    );
    $(".inspector").setAttribute(
      "aria-label",
      t("Enlarge the Inspector", "放大查看素材信息"),
    );
  };
}

export function setupStories(reduce) {
  const people = setupCreators(reduce);
  const translations = all("[data-cn]").map((el) => [el, el.textContent]);
  const dialog = setupDialog(),
    palette = setupPalette(reduce),
    save = setupSave(reduce),
    reel = setupReel(reduce);
  const opening = $(".save-story"),
    filter = $(".palette"),
    browse = $(".browse"),
    grade = $(".grade"),
    library = $(".library"),
    split = $(".comparison-zone input");
  const frame = $(".compare");
  let comparing = false,
    t;
  function compare(fraction) {
    frame.style.setProperty("--fraction", fraction);
    split.value = Math.round(100 * fraction);
    split.setAttribute(
      "aria-valuetext",
      t(split.value + "% original", "原图 " + split.value + "%"),
    );
  }
  split.oninput = () => {
    comparing = true;
    compare(split.valueAsNumber / 100);
  };
  const scenes = [opening, filter, browse, grade, library];
  const tiles = all(".tile");
  return {
    translate(translate) {
      t = translate;
      translations.forEach(
        ([el, en]) => (el.textContent = t(en, el.dataset.cn)),
      );
      dialog(t);
      palette(t);
      reel.translate(t);
      people.translate(t);
      compare(split.valueAsNumber / 100);
    },
    paint() {
      const vh = innerHeight;
      people.paint(vh, ease);
      const rects = scenes.map((s) => s.getBoundingClientRect());
      const still = reduce.matches;
      const gridTop = $("#bento").getBoundingClientRect().top;
      const tileTops = tiles.map((tile) => tile.offsetTop + gridTop);
      const saveScene = opening.querySelector(".scene").offsetHeight;
      const reelScene = browse.querySelector(".scene").offsetHeight;
      const splitY = frame.getBoundingClientRect();
      tiles.forEach((tile, i) => {
        const offset = (i % 3) * 0.038;
        tile.style.setProperty(
          "--tile",
          still ? 1 : ease(1 - tileTops[i] / vh, -0.04 + offset, 0.28 + offset),
        );
      });
      scenes.forEach((el, i) => {
        const { top, height } = rects[i];
        const entrance = still ? 1 : ease(1 - top / vh, 0.07, 0.67);
        el.style.setProperty("--in", entrance);
        if (el === opening) {
          const progress = clamp(-top / Math.max(1, height - saveScene));
          const drift =
            progress +
            clamp(top / saveScene) -
            clamp((saveScene - height - top) / saveScene);
          save(
            progress,
            entrance,
            still || height <= saveScene + 1,
            saveScene * (0.157 - 0.314 * drift),
          );
        }
        if (el === browse) {
          const progress = clamp(-top / Math.max(1, height - reelScene));
          reel.paint(
            clamp((progress - 0.055) / 0.865),
            top < 0.23 * vh && top + height > 0.77 * vh,
          );
        }
        if (el === grade && !comparing)
          compare(
            still ? 0.5 : 0.98 - 0.5 * ease(1 - splitY.top / vh, 0.19, 0.79),
          );
        if (el === library)
          el.style.setProperty(
            "--fold",
            still ? 0.2 : ease(1 - top / vh, 0.34, 1.08),
          );
      });
    },
  };
}
