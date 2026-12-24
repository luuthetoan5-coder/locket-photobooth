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

const DECORATIVE_CAPTIONS = [
  makeStaticCaption("tet_lixi_2027", "Tết lì xì tôi: 500k hay nhiều hơn?", "🧧", ["#145369", "#D32F2F"], "#FFFFFFE6", 9),
  makeStaticCaption("halloween_custom", "Halloween", "🎃", ["#7C2D12", "#EA580C"], "#FFFFFFE6", 10),
  makeStaticCaption("noel_green_custom", "Giáng sinh an lành", "🕯️", ["#14532D", "#16A34A"], "#FFFFFFE6", 11),
  makeStaticCaption("noel_red_custom", "Giáng sinh an lành", "🎄", ["#991B1B", "#EF4444"], "#FFFFFFE6", 12),
  makeStaticCaption("hello_2027_gold", "Xin chào 2027!", "🙌", ["#FEF08A", "#FBBF24"], "#18181BE6", 13),
  makeStaticCaption("hello_2027_purple", "Xin chào 2027!", "🌠", ["#4338CA", "#7C3AED"], "#FFFFFFE6", 14),
  makeStaticCaption("year_2027", "2027", "✨", ["#F97316", "#EF4444"], "#FFFFFFE6", 15),
  makeStaticCaption("breaking_news_custom", "Tin nóng", "📰", ["#B91C1C", "#EF4444"], "#FFFFFFE6", 16),
  makeStaticCaption("quote_custom", "Trích dẫn", "❝", ["#F4F4F5", "#D4D4D8"], "#18181BE6", 17)
];

// 1. Quét tên cổng API Locket (không sửa dữ liệu, chỉ ghi nhận khi thấy cổng mới)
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
  // 2. Chiều gửi Firebase: xóa cache + giả lập US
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
  // 3. Chiều nhận Firebase: chèn thẳng 9 chú thích vào nhóm Decorative có sẵn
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
                copy.sort_order = 18 + idx;
                return copy;
              });
              dec.items = [...DECORATIVE_CAPTIONS, ...cleanedOld];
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
        decorativeItemsCount: injectedCount,
        allKeys: Object.keys(entries)
      };
    } else {
      debugPayload = { type: "firebase_no_entries_v27", state: cfg && cfg.state ? cfg.state : "unknown" };
    }
  } catch (e) {
    debugPayload = { type: "firebase_err_v27", err: String(e) };
  }

  postDebug(debugPayload, () => $done({ body }));
}
