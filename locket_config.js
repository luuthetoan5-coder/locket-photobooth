const RENDER_DEBUG = "https://locket-photobooth.onrender.com/debug-cfg";
const isResponse = typeof $response !== "undefined";
const reqUrl = ($request && $request.url) || "";
const isFirebase = reqUrl.includes("firebaseremoteconfig.googleapis.com");

function postDebug(payload, cb) {
  try {
    $httpClient.post(
      {
        url: RENDER_DEBUG,
        timeout: 3,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      },
      () => cb()
    );
  } catch (e) {
    cb();
  }
}

function makeCaptionItem(id, text, emoji, colors, textColor, sortOrder) {
  const caption = {
    background: { colors },
    max_lines: 1,
    text,
    localized_text: { en: text, vi: text },
    text_color: textColor || "#FFFFFFE6",
    type: "static_content"
  };
  if (emoji) {
    caption.icon = { data: emoji, type: "emoji" };
  }
  return {
    overlay_id: `caption:${id}`,
    source: "remote",
    caption,
    sort_order: sortOrder
  };
}

const CAPTION_PRESETS = [
  makeCaptionItem("tet_lixi_2027", "Tết lì xì tôi: 500k hay nhiều hơn?", "🧧🧧", ["#16657A", "#C62828"], "#FFFFFFE6", 9),
  makeCaptionItem("halloween_custom", "Halloween", "🎃", ["#5D2A0C", "#C85A17"], "#FFFFFFE6", 10),
  makeCaptionItem("noel_green_custom", "Giáng sinh an lành", "🕯️", ["#14532D", "#16A34A"], "#FFFFFFE6", 11),
  makeCaptionItem("noel_red_custom", "Giáng sinh an lành", "🎄", ["#991B1B", "#DC2626"], "#FFFFFFE6", 12),
  makeCaptionItem("hello_2027_gold", "Xin chào 2027!", "🥂", ["#FFE58F", "#F5B82E"], "#18181BE6", 13),
  makeCaptionItem("hello_2027_purple", "Xin chào 2027!", "🌠", ["#3B28CC", "#7C3AED"], "#FFFFFFE6", 14),
  makeCaptionItem("year_2027", "2027", "", ["#FB7185", "#EA580C"], "#FFFFFFE6", 15),
  makeCaptionItem("zodiac_capricorn", "Mùa Ma Kết", "♑", ["#334155", "#475569"], "#FFFFFFE6", 16),
  makeCaptionItem("breaking_news_custom", "Tin nóng", "📰", ["#EF4444", "#B91C1C"], "#FFFFFFE6", 17),
  makeCaptionItem("quote_custom", "Trích dẫn", "❝", ["#F4F4F5", "#E4E4E7"], "#18181BE6", 18),
  makeCaptionItem("review_custom", "Review", "⭐", ["#2C2C2E", "#2C2C2E"], "#FFFFFFE6", 19),
  makeCaptionItem("tiktok_link_custom", "Thêm một liên kết", "🔗", ["#27272A", "#27272A"], "#FFFFFFE6", 20)
];

if (!isFirebase) {
  const m = reqUrl.match(/^https?:\/\/([^/]+)(\/[^?]*)/);
  const endpoint = m ? m[1] + m[2] : "";
  if (!endpoint) {
    $done({});
  } else {
    const raw = $persistentStore.read("locket_api_list_v27") || "";
    const list = raw ? raw.split("|") : [];
    if (list.includes(endpoint)) {
      $done({});
    } else {
      list.push(endpoint);
      $persistentStore.write(list.join("|"), "locket_api_list_v27");
      postDebug({ type: "locket_apis_v27", latest: endpoint, all: list }, () => $done({}));
    }
  }
} else if (!isResponse) {
  const headers = Object.assign({}, $request.headers);
  for (const key of Object.keys(headers)) {
    const lk = key.toLowerCase();
    if (
      lk === "if-none-match" ||
      lk === "x-goog-if-none-match" ||
      lk === "if-modified-since" ||
      lk === "content-length"
    ) {
      delete headers[key];
    }
  }
  let reqBody = $request.body;
  if (reqBody) {
    try {
      const obj = JSON.parse(reqBody);
      obj.countryCode = "US";
      obj.timeZone = "America/New_York";
      reqBody = JSON.stringify(obj);
    } catch (e) {}
  }
  $done(reqBody ? { headers, body: reqBody } : { headers });
} else {
  let body = $response.body || "";
  let debugPayload = null;

  try {
    const cfg = JSON.parse(body);
    const entries = cfg && cfg.entries && typeof cfg.entries === "object" ? cfg.entries : null;

    if (entries) {
      let injectedCount = 0;

      if (typeof entries.overlay_items === "string") {
        try {
          const sections = JSON.parse(entries.overlay_items);
          if (Array.isArray(sections)) {
            const dec = sections.find((s) => s && s.section === "Decorative" && Array.isArray(s.items));
            if (dec) {
              const cleanedOld = dec.items.map((it, idx) => {
                const copy = Object.assign({}, it);
                delete copy.daily_start_hour;
                delete copy.daily_end_hour;
                copy.sort_order = 21 + idx;
                return copy;
              });
              dec.items = [...CAPTION_PRESETS, ...cleanedOld];
              injectedCount = dec.items.length;
              entries.overlay_items = JSON.stringify(sections);
            }
          }
        } catch (e) {}
      }

      if (typeof entries.feature_gates === "string") {
        try {
          const fg = JSON.parse(entries.feature_gates);
          if (fg.longer_video === "disabled") fg.longer_video = "subscriber";
          entries.feature_gates = JSON.stringify(fg);
        } catch (e) {}
      }

      entries.beta_features_enabled = "true";
      entries.link_caption_link_enabled = "true";
      entries.music_caption_enabled = "true";
      entries.music_caption_song_preview_enabled = "true";

      body = JSON.stringify(cfg);
      debugPayload = {
        type: "firebase_res_v27",
        totalKeys: Object.keys(entries).length,
        decorativeItemsCount: injectedCount
      };
    } else {
      debugPayload = { type: "firebase_no_entries_v27", state: cfg && cfg.state ? cfg.state : "unknown" };
    }
  } catch (e) {
    debugPayload = { type: "firebase_err_v27", err: String(e) };
  }

  postDebug(debugPayload, () => $done({ body }));
}
