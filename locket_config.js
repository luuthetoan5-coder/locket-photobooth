const RENDER_DEBUG = "https://locket-photobooth.onrender.com/debug-cfg";
const isResponse = typeof $response !== "undefined";

function postDebug(payload, cb) {
  try {
    $httpClient.post(
      {
        url: RENDER_DEBUG,
        timeout: 4,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      },
      () => cb()
    );
  } catch (e) {
    cb();
  }
}

function unlockFeatureGates(obj) {
  if (!obj || typeof obj !== "object") return [];
  const turnedOn = [];
  const allowWords = [
    "filter", "look", "ai", "booth", "photo", "caption", "overlay",
    "quote", "news", "step", "workout", "fitness", "health", "music",
    "shazam", "recognize", "tiktok", "link", "create", "style", "custom"
  ];
  const blockWords = ["disable", "hide", "kill", "limit", "paywall", "block"];

  for (const k of Object.keys(obj)) {
    const lk = k.toLowerCase();
    const val = obj[k];
    const ok = allowWords.some((w) => lk.includes(w)) && !blockWords.some((w) => lk.includes(w));
    if (val === false && ok) {
      obj[k] = true;
      turnedOn.push(k);
    } else if (val && typeof val === "object" && !Array.isArray(val)) {
      if (val.enabled === false && ok) {
        val.enabled = true;
        turnedOn.push(k + ".enabled");
      }
    }
  }
  return turnedOn;
}

if (!isResponse) {
  const headers = Object.assign({}, $request.headers);
  for (const key of Object.keys(headers)) {
    const lk = key.toLowerCase();
    if (lk === "if-none-match" || lk === "x-goog-if-none-match" || lk === "if-modified-since") {
      delete headers[key];
    }
  }

  let reqBody = $request.body;
  let origCountry = "";
  if (reqBody) {
    try {
      const obj = JSON.parse(reqBody);
      origCountry = obj.countryCode || "";
      obj.countryCode = "US";
      obj.timeZone = "America/New_York";
      reqBody = JSON.stringify(obj);
    } catch (e) {}
  }

  postDebug(
    {
      type: "firebase_req_v25",
      origCountry,
      spoofedUS: Boolean(reqBody)
    },
    () => $done(reqBody ? { headers, body: reqBody } : { headers })
  );
} else {
  let body = $response.body || "";
  let debugPayload = null;

  try {
    const cfg = JSON.parse(body);
    const entries = cfg && cfg.entries && typeof cfg.entries === "object" ? cfg.entries : null;

    if (entries) {
      const important = {};
      const flags = {};
      const extraKeys = [];
      let flippedGates = [];

      const EXACT_KEYS = [
        "feature_gates",
        "feature_gates_override",
        "overlay_items",
        "overlay_dynamic_captions",
        "overlay_status_captions",
        "overlays_config",
        "overlays_v2_config",
        "camera_styles_config",
        "camera_styles_premium",
        "beta_features_enabled",
        "captions_enabled",
        "link_caption_link_enabled",
        "music_caption_enabled",
        "music_caption_song_preview_enabled",
        "upsell_features",
        "profile_badge_visible"
      ];

      for (const k of EXACT_KEYS) {
        if (Object.prototype.hasOwnProperty.call(entries, k)) {
          important[k] = entries[k];
        }
      }

      for (const k of Object.keys(entries)) {
        if (/^flag_\d+$/.test(k)) {
          flags[k] = entries[k];
        }
        const lk = k.toLowerCase();
        if (
          (lk.includes("filter") || lk.includes("look") || lk.includes("ai_") || lk.includes("booth")) &&
          !lk.includes("sentry") &&
          !lk.includes("appsflyer")
        ) {
          extraKeys.push(k);
          important[k] = entries[k];
        }
      }

      // Thử bật tự động các cờ trong feature_gates nếu có
      if (typeof entries.feature_gates === "string") {
        try {
          const fg = JSON.parse(entries.feature_gates);
          flippedGates = unlockFeatureGates(fg);
          if (flippedGates.length > 0) {
            entries.feature_gates = JSON.stringify(fg);
          }
        } catch (e) {}
      }

      // Bật sẵn các cờ chú thích nhạc & link
      if (entries.link_caption_link_enabled === "false") entries.link_caption_link_enabled = "true";
      if (entries.music_caption_enabled === "false") entries.music_caption_enabled = "true";
      if (entries.music_caption_song_preview_enabled === "false") entries.music_caption_song_preview_enabled = "true";

      body = JSON.stringify(cfg);
      debugPayload = {
        type: "firebase_res_v25",
        totalKeys: Object.keys(entries).length,
        flippedGates,
        extraKeys,
        flags,
        important
      };
    } else {
      debugPayload = { type: "firebase_no_entries", state: cfg && cfg.state ? cfg.state : "unknown" };
    }
  } catch (e) {
    debugPayload = { type: "firebase_err", err: String(e) };
  }

  postDebug(debugPayload, () => $done({ body }));
}
