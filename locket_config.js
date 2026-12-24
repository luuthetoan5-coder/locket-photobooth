const RENDER_DEBUG = "https://locket-photobooth.onrender.com/debug-cfg";
const isResponse = typeof $response !== "undefined";

const CUSTOM_CATEGORIES = [
  {
    id: "pb_cat_noel",
    name: "Giáng Sinh 🎄",
    items: [
      {
        id: "noel_doodle",
        name: "Noel Doodle Cute",
        url: "https://locket-photobooth.onrender.com/frames/noel_doodle.png"
      }
    ]
  },
  {
    id: "pb_cat_couple",
    name: "Ghép Đôi",
    items: [
      {
        id: "day_to_hong",
        name: "Dây Tơ Hồng Định Mệnh",
        url: "https://locket-photobooth.onrender.com/frames/day_to_hong.png"
      }
    ]
  },
  {
    id: "pb_cat_trend",
    name: "Trend",
    items: [
      {
        id: "khen_che",
        name: "Khen & Chê",
        url: "https://locket-photobooth.onrender.com/frames/khen_che.png"
      }
    ]
  },
  {
    id: "pb_cat_4grid",
    name: "Khung 4 Ô",
    items: [
      {
        id: "melody_pink",
        name: "My Melody Nơ Hồng",
        url: "https://locket-photobooth.onrender.com/frames/melody_pink.png"
      }
    ]
  }
];

function cloneItemFromSample(sample, custom, categoryName) {
  const item = Object.assign({}, sample);
  for (const key of Object.keys(item)) {
    const lk = key.toLowerCase();
    const val = item[key];
    if (lk === "id" || lk === "filter_id" || lk === "filterid" || lk === "slug" || lk === "key") {
      item[key] = custom.id;
    } else if (lk === "name" || lk === "title" || lk === "label" || lk === "display_name" || lk === "displayname") {
      item[key] = custom.name;
    } else if (lk === "category" || lk === "category_name" || lk === "categoryname" || lk === "section") {
      if (categoryName) item[key] = categoryName;
    } else if (typeof val === "string" && /^https?:\/\//i.test(val)) {
      item[key] = custom.url;
    } else if (typeof val === "boolean" && (lk.includes("gold") || lk.includes("lock") || lk.includes("pro"))) {
      item[key] = false;
    }
  }
  return item;
}

function injectIntoFilterJson(parsed) {
  if (Array.isArray(parsed) && parsed.length > 0 && parsed[0] && typeof parsed[0] === "object") {
    const sampleCat = parsed[0];
    const arrayKey = Object.keys(sampleCat).find(
      (k) => Array.isArray(sampleCat[k]) && sampleCat[k].length > 0 && typeof sampleCat[k][0] === "object"
    );
    if (arrayKey) {
      const injected = CUSTOM_CATEGORIES.map((cat) => {
        const clonedCat = Object.assign({}, sampleCat);
        for (const key of Object.keys(clonedCat)) {
          const lk = key.toLowerCase();
          if (lk === "id" || lk === "category_id" || lk === "categoryid" || lk === "key") {
            clonedCat[key] = cat.id;
          } else if (lk === "name" || lk === "title" || lk === "label" || lk === "display_name" || lk === "displayname") {
            clonedCat[key] = cat.name;
          }
        }
        clonedCat[arrayKey] = cat.items.map((it) => cloneItemFromSample(sampleCat[arrayKey][0], it, cat.name));
        return clonedCat;
      });
      return { modified: true, data: [...injected, ...parsed], sampleCat, sampleItem: sampleCat[arrayKey][0] };
    }
    const injectedItems = CUSTOM_CATEGORIES.flatMap((cat) =>
      cat.items.map((it) => cloneItemFromSample(parsed[0], it, cat.name))
    );
    return { modified: true, data: [...injectedItems, ...parsed], sampleCat: null, sampleItem: parsed[0] };
  }

  if (parsed && typeof parsed === "object") {
    for (const topKey of Object.keys(parsed)) {
      if (Array.isArray(parsed[topKey]) && parsed[topKey].length > 0) {
        const inner = injectIntoFilterJson(parsed[topKey]);
        if (inner.modified) {
          parsed[topKey] = inner.data;
          return { modified: true, data: parsed, sampleCat: inner.sampleCat, sampleItem: inner.sampleItem };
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
  $done({ headers });
} else {
  let body = $response.body || "";
  let debugPayload = null;

  try {
    const cfg = JSON.parse(body);
    const entries = cfg && cfg.entries && typeof cfg.entries === "object" ? cfg.entries : null;

    if (entries) {
      const keys = Object.keys(entries);
      let matchedInfo = null;
      const filterPreview = {};

      for (const k of keys) {
        const lk = k.toLowerCase();
        const val = entries[k];

        if (
          lk.includes("filter") ||
          lk.includes("look") ||
          lk.includes("style") ||
          lk.includes("photo") ||
          lk.includes("caption") ||
          lk.includes("camera") ||
          lk.includes("ai")
        ) {
          filterPreview[k] = typeof val === "string" ? val.slice(0, 600) : val;
        }

        if (
          val === "false" &&
          (lk.includes("create_filter") || lk.includes("custom_filter") || lk.includes("photobooth"))
        ) {
          entries[k] = "true";
        }

        if (
          typeof val === "string" &&
          (val.includes("Okay Wig") || val.includes("Bowling Ball") || val.includes("Goofy"))
        ) {
          try {
            const parsed = JSON.parse(val);
            const res = injectIntoFilterJson(parsed);
            if (res.modified) {
              entries[k] = JSON.stringify(res.data);
              matchedInfo = {
                matchedKey: k,
                sampleCat: res.sampleCat,
                sampleItem: res.sampleItem
              };
            }
          } catch (e) {}
        }
      }

      body = JSON.stringify(cfg);
      debugPayload = {
        type: "firebase_cfg",
        state: cfg.state || "",
        totalKeys: keys.length,
        matchedInfo,
        filterPreview,
        keys
      };
    } else {
      debugPayload = {
        type: "firebase_no_entries",
        state: cfg && cfg.state ? cfg.state : "unknown"
      };
    }
  } catch (e) {
    debugPayload = { type: "firebase_parse_err", err: String(e) };
  }

  try {
    $httpClient.post(
      {
        url: RENDER_DEBUG,
        timeout: 3,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(debugPayload)
      },
      () => $done({ body })
    );
  } catch (e) {
    $done({ body });
  }
}
