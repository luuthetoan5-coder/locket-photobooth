const RENDER_DEBUG = "https://locket-photobooth.onrender.com/debug-cfg";
const isResponse = typeof $response !== "undefined";

function makeStaticCaption(id, text, emoji, colors, textColor, sortOrder) {
  return {
    overlay_id: `caption:${id}`,
    source: "remote",
    caption: {
      background: { colors },
      icon: { data: emoji, type: "emoji" },
      max_lines: 1,
      text,
      localized_text: { en: text, vi: text },
      text_color: textColor || "#FFFFFFE6",
      type: "static_content"
    },
    sort_order: sortOrder
  };
}

const SEASONAL_CAPTIONS = [
  makeStaticCaption("tet_lixi_2027", "Tết lì xì tôi: 500k hay nhiều hơn?", "🧧", ["#145369", "#D32F2F"], "#FFFFFFE6", 20),
  makeStaticCaption("halloween_custom", "Halloween", "🎃", ["#7C2D12", "#EA580C"], "#FFFFFFE6", 21),
  makeStaticCaption("noel_green_custom", "Giáng sinh an lành", "🕯️", ["#14532D", "#16A34A"], "#FFFFFFE6", 22),
  makeStaticCaption("noel_red_custom", "Giáng sinh an lành", "🎄", ["#991B1B", "#EF4444"], "#FFFFFFE6", 23),
  makeStaticCaption("hello_2027_gold", "Xin chào 2027!", "🙌", ["#FEF08A", "#FBBF24"], "#18181BE6", 24),
  makeStaticCaption("hello_2027_purple", "Xin chào 2027!", "🌠", ["#4338CA", "#7C3AED"], "#FFFFFFE6", 25),
  makeStaticCaption("year_2027", "2027", "✨", ["#F97316", "#EF4444"], "#FFFFFFE6", 26),
  makeStaticCaption("breaking_news_custom", "Tin nóng", "📰", ["#B91C1C", "#EF4444"], "#FFFFFFE6", 27),
  makeStaticCaption("quote_custom", "Trích dẫn", "❝", ["#F4F4F5", "#D4D4D8"], "#18181BE6", 28)
];

const IGNORE_PREFIXES = [
  "android_", "history_ads_", "history_ad_", "sentry_", "rollcall_",
  "invite_", "signup_", "sign_up_", "widget_", "upload_", "onboarding_",
  "privacy_choices_", "nimbus_", "paywall_", "friend_suggestion",
  "smart_suggestion", "notification_", "live_activity_", "memory_"
];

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

if (!isResponse) {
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
  let reqSummary = null;
  if (reqBody) {
    try {
      const obj = JSON.parse(reqBody);
      reqSummary = {
        keys: Object.keys(obj),
        origCountry: obj.countryCode || "",
        origLang: obj.languageCode || "",
        origTz: obj.timeZone || "",
        appVersion: obj.appVersion || ""
      };
      obj.countryCode = "US";
      obj.timeZone = "America/New_York";
      reqBody = JSON.stringify(obj);
    } catch (e) {}
  }

  postDebug(
    { type: "firebase_req_v26", reqSummary },
    () => $done(reqBody ? { headers, body: reqBody } : { headers })
  );
} else {
  let body = $response.body || "";
  let debugPayload = null;

  try {
    const cfg = JSON.parse(body);
    const entries = cfg && cfg.entries && typeof cfg.entries === "object" ? cfg.entries : null;

    if (entries) {
      // 1. Bơm bộ Chú thích chuẩn vào overlay_items (giữ nguyên General, thêm Seasonal, mở 24/7 Decorative)
      if (typeof entries.overlay_items === "string") {
        try {
          const sections = JSON.parse(entries.overlay_items);
          if (Array.isArray(sections)) {
            for (const sec of sections) {
              if (sec && sec.section === "Decorative" && Array.isArray(sec.items)) {
                for (const it of sec.items) {
                  delete it.daily_start_hour;
                  delete it.daily_end_hour;
                }
              }
            }
            const seasonalIdx = sections.findIndex((s) => s && s.section === "Seasonal");
            if (seasonalIdx !== -1 && Array.isArray(sections[seasonalIdx].items)) {
              sections[seasonalIdx].items = [...SEASONAL_CAPTIONS, ...sections[seasonalIdx].items];
            } else {
              sections.splice(1, 0, { section: "Seasonal", items: SEASONAL_CAPTIONS });
            }
            entries.overlay_items = JSON.stringify(sections);
          }
        } catch (e) {}
      }

      // 2. Mở thêm cờ tính năng trong feature_gates và beta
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

      // 3. Gom toàn bộ khóa quan trọng (bỏ qua quảng cáo/android) để soi chính xác khóa AI Filter vùng Mỹ
      const allKeys = Object.keys(entries);
      const interestingValues = {};
      for (const k of allKeys) {
        if (IGNORE_PREFIXES.some((p) => k.startsWith(p))) continue;
        const v = entries[k];
        if (k === "overlay_items") {
          interestingValues[k] = "[injected_ok]";
        } else {
          interestingValues[k] = typeof v === "string" && v.length > 400 ? v.slice(0, 400) + "..." : v;
        }
      }

      body = JSON.stringify(cfg);
      debugPayload = {
        type: "firebase_res_v26",
        totalKeys: allKeys.length,
        allKeys,
        interestingValues
      };
    } else {
      debugPayload = { type: "firebase_no_entries", state: cfg && cfg.state ? cfg.state : "unknown" };
    }
  } catch (e) {
    debugPayload = { type: "firebase_err", err: String(e) };
  }

  postDebug(debugPayload, () => $done({ body }));
}
