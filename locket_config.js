const RENDER_DEBUG = "https://locket-photobooth.onrender.com/debug-cfg";
const isResponse = typeof $response !== "undefined";

const CUSTOM_CATEGORIES = [
  {
    id: "pb_cat_noel",
    name: "Photobooth Noel & Lễ Hội 🎄",
    items: [
      { id: "noel_doodle", name: "Noel Doodle Cute", url: "https://locket-photobooth.onrender.com/frames/noel_doodle.png" }
    ]
  },
  {
    id: "pb_cat_tet",
    name: "Photobooth Tết & Ghép Đôi 🧧",
    items: [
      { id: "day_to_hong", name: "Dây Tơ Hồng Định Mệnh", url: "https://locket-photobooth.onrender.com/frames/day_to_hong.png" }
    ]
  },
  {
    id: "pb_cat_trend",
    name: "Photobooth Trend",
    items: [
      { id: "khen_che", name: "Khen & Chê", url: "https://locket-photobooth.onrender.com/frames/khen_che.png" }
    ]
  },
  {
    id: "pb_cat_4grid",
    name: "Khung 4 Ô Cute",
    items: [
      { id: "melody_pink", name: "My Melody Nơ Hồng", url: "https://locket-photobooth.onrender.com/frames/melody_pink.png" }
    ]
  }
];

const CUSTOM_CAPTIONS = [
  { id: "cap_tet_lixi", text: "Tết lì xì tôi: 500k hay nhiều hơn?", emoji: "🧧", colors: ["#164E63", "#DC2626"], textColor: "#FFFFFF" },
  { id: "cap_halloween", text: "Halloween", emoji: "🎃", colors: ["#9A3412", "#EA580C"], textColor: "#FFFFFF" },
  { id: "cap_noel_red", text: "Giáng sinh an lành", emoji: "🎄", colors: ["#B91C1C", "#EF4444"], textColor: "#FFFFFF" },
  { id: "cap_2027_gold", text: "Xin chào 2027!", emoji: "🙌", colors: ["#FEF08A", "#FBBF24"], textColor: "#18181B" },
  { id: "cap_2027_purple", text: "Xin chào 2027!", emoji: "🌠", colors: ["#4F46E5", "#7C3AED"], textColor: "#FFFFFF" },
  { id: "cap_2027_short", text: "2027", emoji: "✨", colors: ["#F97316", "#EF4444"], textColor: "#FFFFFF" }
];

const FEATURE_KEYWORDS = [
  "caption", "news", "breaking", "quote", "step", "workout", "fitness",
  "health", "music", "shazam", "song", "recognize", "tiktok", "link",
  "seasonal", "holiday", "decor", "overlay", "filter", "look", "style",
  "photo", "booth", "create_filter", "custom_filter", "camera", "ai_"
];

const SKIP_KEYWORDS = [
  "disable", "hide", "kill", "block", "maintenance", "force_update",
  "deprecated", "ban", "limit", "restrict", "paywall", "require_"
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

function unlockDatesAndFlags(node, depth = 0) {
  if (!node || typeof node !== "object" || depth > 8) return;
  if (Array.isArray(node)) {
    for (let i = 0; i < node.length; i++) unlockDatesAndFlags(node[i], depth + 1);
    return;
  }
  for (const key of Object.keys(node)) {
    const lk = key.toLowerCase();
    const val = node[key];
    if (typeof val === "boolean") {
      if (lk === "enabled" || lk === "is_enabled" || lk === "active" || lk === "is_active" || lk === "visible") {
        node[key] = true;
      } else if (lk === "hidden" || lk === "is_hidden" || lk === "disabled" || lk === "is_gold" || lk === "gold_only" || lk === "locked") {
        node[key] = false;
      }
    } else if (typeof val === "string") {
      if (lk.includes("start_date") || lk.includes("available_from") || lk.includes("valid_from")) {
        if (/^\d{4}-\d{2}-\d{2}/.test(val)) node[key] = "2020-01-01T00:00:00Z";
      } else if (lk.includes("end_date") || lk.includes("available_until") || lk.includes("valid_to") || lk.includes("expires")) {
        if (/^\d{4}-\d{2}-\d{2}/.test(val)) node[key] = "2099-12-31T23:59:59Z";
      }
    } else if (typeof val === "number") {
      if (lk.includes("start") && val > 1600000000) {
        node[key] = val > 100000000000 ? 1577836800000 : 1577836800;
      } else if ((lk.includes("end") || lk.includes("expir")) && val > 1600000000) {
        node[key] = val > 100000000000 ? 4102444799000 : 4102444799;
      }
    } else if (val && typeof val === "object") {
      unlockDatesAndFlags(val, depth + 1);
    }
  }
}

function cloneFilterItem(sample, custom, categoryName) {
  const item = JSON.parse(JSON.stringify(sample));
  for (const key of Object.keys(item)) {
    const lk = key.toLowerCase();
    const val = item[key];
    if (lk === "id" || lk === "filter_id" || lk === "filterid" || lk === "slug" || lk === "key") item[key] = custom.id;
    else if (lk === "name" || lk === "title" || lk === "label" || lk === "display_name" || lk === "displayname") item[key] = custom.name;
    else if (lk === "category" || lk === "category_name" || lk === "categoryname" || lk === "section") { if (categoryName) item[key] = categoryName; }
    else if (typeof val === "string" && /^https?:\/\//i.test(val)) item[key] = custom.url;
    else if (typeof val === "boolean" && (lk.includes("gold") || lk.includes("lock") || lk.includes("pro"))) item[key] = false;
  }
  return item;
}

function injectFilters(parsed) {
  if (Array.isArray(parsed) && parsed.length > 0 && parsed[0] && typeof parsed[0] === "object") {
    const sampleCat = parsed[0];
    const arrayKey = Object.keys(sampleCat).find(
      (k) => Array.isArray(sampleCat[k]) && sampleCat[k].length > 0 && typeof sampleCat[k][0] === "object"
    );
    if (arrayKey) {
      const injected = CUSTOM_CATEGORIES.map((cat) => {
        const clonedCat = JSON.parse(JSON.stringify(sampleCat));
        for (const key of Object.keys(clonedCat)) {
          const lk = key.toLowerCase();
          if (lk === "id" || lk === "category_id" || lk === "categoryid" || lk === "key") clonedCat[key] = cat.id;
          else if (lk === "name" || lk === "title" || lk === "label" || lk === "display_name" || lk === "displayname") clonedCat[key] = cat.name;
        }
        clonedCat[arrayKey] = cat.items.map((it) => cloneFilterItem(sampleCat[arrayKey][0], it, cat.name));
        return clonedCat;
      });
      return { modified: true, data: [...injected, ...parsed] };
    }
    const injectedItems = CUSTOM_CATEGORIES.flatMap((cat) =>
      cat.items.map((it) => cloneFilterItem(parsed[0], it, cat.name))
    );
    return { modified: true, data: [...injectedItems, ...parsed] };
  }
  if (parsed && typeof parsed === "object") {
    for (const topKey of Object.keys(parsed)) {
      if (Array.isArray(parsed[topKey]) && parsed[topKey].length > 0) {
        const inner = injectFilters(parsed[topKey]);
        if (inner.modified) {
          parsed[topKey] = inner.data;
          return { modified: true, data: parsed };
        }
      }
    }
  }
  return { modified: false, data: parsed };
}

function cloneCaptionItem(sample, cap) {
  const item = JSON.parse(JSON.stringify(sample));
  for (const key of Object.keys(item)) {
    const lk = key.toLowerCase();
    const val = item[key];
    if (lk === "id" || lk === "caption_id" || lk === "overlay_id" || lk === "key") item[key] = cap.id;
    else if ((lk === "text" || lk === "title" || lk === "label" || lk === "name" || lk === "alt_text") && typeof val === "string") item[key] = cap.text;
    else if (lk === "text_color" || lk === "textcolor") item[key] = cap.textColor;
    else if (lk === "colors" && Array.isArray(val)) item[key] = cap.colors;
    else if (lk === "background" && val && typeof val === "object" && Array.isArray(val.colors)) val.colors = cap.colors;
    else if (lk === "icon" && val && typeof val === "object") { val.type = "emoji"; val.data = cap.emoji; }
    else if (lk === "emoji" && typeof val === "string") item[key] = cap.emoji;
    else if (val && typeof val === "object" && !Array.isArray(val) && (lk === "data" || lk === "payload")) item[key] = cloneCaptionItem(val, cap);
  }
  unlockDatesAndFlags(item);
  return item;
}

function injectCaptions(parsed) {
  unlockDatesAndFlags(parsed);
  if (Array.isArray(parsed) && parsed.length > 0 && parsed[0] && typeof parsed[0] === "object") {
    const sample = parsed[0];
    const nestedKey = Object.keys(sample).find(
      (k) => Array.isArray(sample[k]) && sample[k].length > 0 && typeof sample[k][0] === "object"
    );
    if (nestedKey) {
      const customItems = CUSTOM_CAPTIONS.map((c) => cloneCaptionItem(sample[nestedKey][0], c));
      sample[nestedKey] = [...customItems, ...sample[nestedKey]];
      return { modified: true, data: parsed };
    }
    const customItems = CUSTOM_CAPTIONS.map((c) => cloneCaptionItem(sample, c));
    return { modified: true, data: [...customItems, ...parsed] };
  }
  if (parsed && typeof parsed === "object") {
    for (const k of Object.keys(parsed)) {
      if (Array.isArray(parsed[k]) && parsed[k].length > 0) {
        const inner = injectCaptions(parsed[k]);
        if (inner.modified) {
          parsed[k] = inner.data;
          return { modified: true, data: parsed };
        }
      }
    }
  }
  return { modified: false, data: parsed };
}

if (!isResponse) {
  const headers = Object.assign({}, $request.headers);
  for (const key of Object.keys(headers)) {
    const lk = key.toLowerCase();
    if (lk === "if-none-match" || lk === "x-goog-if-none-match" || lk === "if-modified-since") {
      delete headers[key];
    }
  }
  postDebug(
    { type: "firebase_req", url: ($request.url || "").split("?")[0] },
    () => $done({ headers })
  );
} else {
  let body = $response.body || "";
  let debugPayload = null;

  try {
    const cfg = JSON.parse(body);
    const entries = cfg && cfg.entries && typeof cfg.entries === "object" ? cfg.entries : null;

    if (entries) {
      const keys = Object.keys(entries);
      const flippedFlags = [];
      const jsonPreviews = {};
      let matchedFilterKey = null;
      let matchedCaptionKey = null;

      for (const k of keys) {
        const lk = k.toLowerCase();
        const val = entries[k];
        const isFeature = FEATURE_KEYWORDS.some((w) => lk.includes(w));
        const isSkip = SKIP_KEYWORDS.some((w) => lk.includes(w));

        // 1. Tự mở các cờ tính năng Chú thích / Filter / Tạo diện mạo đang tắt
        if (val === "false" && isFeature && !isSkip) {
          entries[k] = "true";
          flippedFlags.push(k);
        }

        // 2. Xử lý các chuỗi JSON cấu hình Filter & Chú thích
        if (typeof val === "string") {
          const trimmed = val.trim();
          if (trimmed.startsWith("[") || trimmed.startsWith("{")) {
            if (isFeature) {
              jsonPreviews[k] = trimmed.slice(0, 320);
            }
            try {
              const parsed = JSON.parse(trimmed);
              let changed = false;

              if (val.includes("Okay Wig") || val.includes("Bowling Ball") || val.includes("Goofy")) {
                const r = injectFilters(parsed);
                if (r.modified) {
                  entries[k] = JSON.stringify(r.data);
                  matchedFilterKey = k;
                  changed = true;
                }
              } else if (
                val.includes("Party Time!") ||
                val.includes("Goodnight") ||
                val.includes("OOTD") ||
                val.includes("Miss you") ||
                val.includes("Halloween") ||
                val.includes("Christmas") ||
                val.includes("Giáng sinh")
              ) {
                const r = injectCaptions(parsed);
                if (r.modified) {
                  entries[k] = JSON.stringify(r.data);
                  matchedCaptionKey = k;
                  changed = true;
                }
              } else if (isFeature) {
                unlockDatesAndFlags(parsed);
                entries[k] = JSON.stringify(parsed);
                changed = true;
              }

              if (changed && !jsonPreviews[k]) {
                jsonPreviews[k] = trimmed.slice(0, 320);
              }
            } catch (e) {}
          }
        }
      }

      body = JSON.stringify(cfg);
      debugPayload = {
        type: "firebase_res",
        state: cfg.state || "",
        totalKeys: keys.length,
        flippedFlags,
        matchedFilterKey,
        matchedCaptionKey,
        jsonPreviews,
        keys
      };
    } else {
      debugPayload = { type: "firebase_no_entries", state: cfg && cfg.state ? cfg.state : "unknown" };
    }
  } catch (e) {
    debugPayload = { type: "firebase_err", err: String(e) };
  }

  postDebug(debugPayload, () => $done({ body }));
}
