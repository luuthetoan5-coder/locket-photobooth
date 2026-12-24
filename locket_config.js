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

function buildInjectedCategories(sampleCat, arrayKey, sampleItem) {
  return CUSTOM_CATEGORIES.map((cat) => {
    const clonedCat = Object.assign({}, sampleCat);
    for (const key of Object.keys(clonedCat)) {
      const lk = key.toLowerCase();
      if (lk === "id" || lk === "category_id" || lk === "categoryid" || lk === "key") {
        clonedCat[key] = cat.id;
      } else if (lk === "name" || lk === "title" || lk === "label" || lk === "display_name" || lk === "displayname") {
        clonedCat[key] = cat.name;
      }
    }
    clonedCat[arrayKey] = cat.items.map((it) => cloneItemFromSample(sampleItem, it, cat.name));
    return clonedCat;
  });
}

function injectIntoFilterJson(parsed) {
  // Trường hợp 1: Mảng các danh mục [{ title: "Goofy", filters/items: [...] }]
  if (Array.isArray(parsed) && parsed.length > 0 && parsed[0] && typeof parsed[0] === "object") {
    const sampleCat = parsed[0];
    const arrayKey = Object.keys(sampleCat).find(
      (k) => Array.isArray(sampleCat[k]) && sampleCat[k].length > 0 && typeof sampleCat[k][0] === "object"
    );
    if (arrayKey) {
      const injected = buildInjectedCategories(sampleCat, arrayKey, sampleCat[arrayKey][0]);
      return { modified: true, data: [...injected, ...parsed], sampleCat, sampleItem: sampleCat[arrayKey][0] };
    }
    // Trường hợp 2: Mảng phẳng các item có trường category
    const injectedItems = CUSTOM_CATEGORIES.flatMap((cat) =>
      cat.items.map((it) => cloneItemFromSample(parsed[0], it, cat.name))
    );
    return { modified: true, data: [...injectedItems, ...parsed], sampleCat: null, sampleItem: parsed[0] };
  }

  // Trường hợp 3: Object bọc ngoài danh sách danh mục (vd: { categories: [...] })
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
  if (!body) {
    $done({ body });
  } else {
    let debugPayload = null;

    try {
      const cfg = JSON.parse(body);
      if (cfg && cfg.entries && typeof cfg.entries === "object") {
        const entries = cfg.entries;
        const keys = Object.keys(entries);
        let matchedInfo = null;

        for (const k of keys) {
          const lk = k.toLowerCase();
          const val = entries[k];

          // Bật cờ mở nút "Tạo diện mạo" (create filter) nếu đang tắt
          if (val === "false" && (lk.includes("create_filter") || lk.includes("custom_filter") || lk.includes("photobooth"))) {
            entries[k] = "true";
          }

          // Bắt chính xác trường chứa danh sách bộ lọc Goofy / Okay Wig / Bowling Ball
          if (
            typeof val === "string" &&
            (val.includes("Okay Wig") || val.includes("Bowling Ball") || val.includes('"Goofy"'))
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
        if (keys.length > 0) {
          debugPayload = {
            url: ($request.url || "").split("?")[0],
            totalKeys: keys.length,
            matchedInfo,
            keys
          };
        }
      }
    } catch (e) {}

    if (debugPayload) {
      let finished = false;
      const finish = () => {
        if (!finished) {
          finished = true;
          $done({ body });
        }
      };
      setTimeout(finish, 2500);
      $httpClient.post(
        {
          url: RENDER_DEBUG,
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(debugPayload)
        },
        () => finish()
      );
    } else {
      $done({ body });
    }
  }
}
