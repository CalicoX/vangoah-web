const measurementId = "G-E0BQ0YN4BT";
const preference = "vangoah.analytics";
const disableFlag = "ga-disable-" + measurementId;

// Keep campaign attribution without forwarding arbitrary query strings or hashes.
function pageLocation() {
  const url = new URL(location.origin + location.pathname);
  for (const [key, value] of new URLSearchParams(location.search)) {
    if (
      /^utm_(source|medium|campaign|id|content|term)$/.test(key) &&
      value.length <= 100 &&
      !value.includes("@")
    ) {
      url.searchParams.set(key, value);
    }
  }
  return url.href;
}

function startAnalytics() {
  window.dataLayer ??= [];
  window.gtag = function () {
    window.dataLayer.push(arguments);
  };
  window.gtag("consent", "default", {
    analytics_storage: "granted",
    ad_storage: "denied",
    ad_user_data: "denied",
    ad_personalization: "denied",
  });
  window.gtag("js", new Date());
  window.gtag("config", measurementId, {
    page_location: pageLocation(),
    page_referrer: document.referrer ? new URL(document.referrer).origin : "",
    cookie_domain: "none",
    allow_google_signals: false,
    allow_ad_personalization_signals: false,
  });
  const script = document.createElement("script");
  script.async = true;
  script.src = "https://www.googletagmanager.com/gtag/js?id=" + measurementId;
  document.head.append(script);
}

function trackClick(event) {
  if (window[disableFlag]) return;
  const el = event.target.closest("button, a");
  if (!el) return;
  const track = (name, target) =>
    window.gtag("event", name, {
      interaction_target: target,
      site_language: document.documentElement.lang,
    });
  if (el.matches("a.get")) {
    // Before launch the header jumps to #release. Only outbound links count.
    track(
      el.origin === location.origin ? "release_click" : "store_click",
      el.closest("header") ? "header" : "release",
    );
  } else if (el.matches("#tour, .scroll")) {
    track("demo_open", el.id === "tour" ? "header" : "hero");
  } else if (el.dataset.chapter) {
    track("demo_chapter", el.dataset.chapter);
  } else if (el.matches(".still, .smart")) {
    track("feature_open", el.dataset.src || "smart");
  } else if (el.id === "language") {
    track("language_change", document.documentElement.lang);
  }
}

export function setupAnalytics() {
  if (location.origin !== "https://vangoah-web.vercel.app") return;

  const panel = document.querySelector("#cookies");
  const settings = document.querySelector("#cookie-settings");
  const allow = panel.querySelector("#allow");
  const decline = panel.querySelector("#decline");
  let loaded = false;

  function show(open) {
    panel.hidden = !open;
    settings.setAttribute("aria-expanded", String(open));
  }
  function apply(choice) {
    const enabled = choice === "allow";
    window[disableFlag] = !enabled;
    if (enabled && !loaded) {
      loaded = true;
      startAnalytics();
      document.addEventListener("click", trackClick);
    } else if (loaded) {
      window.gtag("consent", "update", {
        analytics_storage: enabled ? "granted" : "denied",
      });
    }
    if (!enabled && (loaded || choice === "decline")) {
      for (const name of ["_ga", "_ga_" + measurementId.slice(2)]) {
        document.cookie = name + "=; Path=/; Max-Age=0; Secure";
      }
    }
    allow.setAttribute("aria-pressed", String(enabled));
    decline.setAttribute("aria-pressed", String(choice === "decline"));
    show(!enabled && choice !== "decline");
  }
  if (navigator.globalPrivacyControl || navigator.doNotTrack === "1") {
    apply("decline");
    return;
  }
  let saved;
  try {
    saved = localStorage.getItem(preference);
  } catch {
    // Storage can be blocked. The current visit can still use the controls.
  }
  settings.hidden = false;
  apply(saved);
  let returnFocus = false;
  settings.onclick = () => {
    show(panel.hidden);
    returnFocus = !panel.hidden;
    if (!panel.hidden) decline.focus({ preventScroll: true });
  };
  for (const button of [allow, decline]) {
    button.onclick = () => {
      try {
        localStorage.setItem(preference, button.id);
      } catch {
        // The choice lasts for this page only.
      }
      apply(button.id);
      if (returnFocus) settings.focus({ preventScroll: true });
      returnFocus = false;
    };
  }
  window.addEventListener("storage", (event) => {
    if (event.key === preference || event.key === null) apply(event.newValue);
  });
}
