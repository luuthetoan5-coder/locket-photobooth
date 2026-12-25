const RENDER_BASE = "https://locket-photobooth.onrender.com";
const reqUrl = ($request && $request.url) || "";
let body = ($response && $response.body) || "";

function makeOverlayCaption(id, text, emoji, colors, textColor, category, sortOrder) {
  const data = {
    background: { colors },
    max_lines: 1,
    text,
    text_color: textColor || "#FFFFFFE6",
    type: "static_content"
  };
  if (emoji) data.icon = { data: emoji, type: "emoji" };
  return {
    alt_text: text,
    data,
    overlay_id: `caption:${id}`,
    overlay_type: "caption",
    category: category || "seasonal",
    sort_order: sortOrder
  };
}

const CUSTOM_OVERLAYS = [
  makeOverlayCaption("tet_lixi_2027", "Tết lì xì tôi: 500k hay nhiều hơn?", "🧧🧧", ["#16657A", "#C62828"], "#FFFFFFE6", "seasonal", 0.01),
  makeOverlayCaption("halloween_custom", "Halloween", "🎃", ["#5D2A0C", "#C85A17"], "#FFFFFFE6", "seasonal", 0.02),
  makeOverlayCaption("noel_green_custom", "Giáng sinh an lành", "🕯️", ["#14532D", "#16A34A"], "#FFFFFFE6", "seasonal", 0.03),
  makeOverlayCaption("noel_red_custom", "Giáng sinh an lành", "🎄", ["#991B1B", "#DC2626"], "#FFFFFFE6", "seasonal", 0.04),
  makeOverlayCaption("hello_2027_gold", "Xin chào 2027!", "🥂", ["#FFE58F", "#F5B82E"], "#18181BE6", "seasonal", 0.05),
  makeOverlayCaption("hello_2027_purple", "Xin chào 2027!", "🌠", ["#3B28CC", "#7C3AED"], "#FFFFFFE6", "seasonal", 0.06),
  makeOverlayCaption("year_2027", "2027", "", ["#FB7185", "#EA580C"], "#FFFFFFE6", "decorative", 900),
  makeOverlayCaption("zodiac_capricorn", "Mùa Ma Kết", "♑", ["#334155", "#475569"], "#FFFFFFE6", "decorative", 901),
  makeOverlayCaption("breaking_news_custom", "Tin nóng", "📰", ["#EF4444", "#B91C1C"], "#FFFFFFE6", "decorative", 902),
  makeOverlayCaption("quote_custom", "Trích dẫn", "❝", ["#F4F4F5", "#E4E4E7"], "#18181BE6", "decorative", 903),
  makeOverlayCaption("review_custom", "Review", "⭐", ["#2C2C2E", "#2C2C2E"], "#FFFFFFE6", "decorative", 904),
  makeOverlayCaption("tiktok_link_custom", "Thêm một liên kết", "🔗", ["#27272A", "#27272A"], "#FFFFFFE6", "decorative", 905)
];

function makeLiveFilter(uid, name, color) {
  return {
    uid,
    name,
    prompt: `photobooth:${uid}`,
    style: "cutout",
    colors: [color || "#18181B"],
    icon: { url: `${RENDER_BASE}/frames/${uid}.png?thumb=1` },
    overlay: true,
    overlay_image_url: `${RENDER_BASE}/frames/${uid}.png`
  };
}

const PHOTOBOOTH_FILTERS = [
  makeLiveFilter("hpu2_red", "HPU2 Đỏ", "#991B1B"),
  makeLiveFilter("hpu2_pink", "HPU2 Hồng", "#E11D48"),
  makeLiveFilter("hpu2_single", "Khung HPU2", "#B91C1C"),
  makeLiveFilter("tet_an_khang", "Tết An Khang", "#B91C1C"),
  makeLiveFilter("tet_ao_dai", "Sắc Son Áo Dài", "#065F46"),
  makeLiveFilter("tet_meo_dao", "Mèo Hoa Đào", "#E11D48"),
  makeLiveFilter("tet_meo_lixi", "Mèo Đỏ Lì Xì", "#991B1B"),
  makeLiveFilter("tet_mua_lan", "Tết Múa Lân", "#B91C1C"),
  makeLiveFilter("vang_trang_ngot_ngao", "Vầng Trăng", "#1E3A8A"),
  makeLiveFilter("noel_santa", "Noel Santa", "#991B1B"),
  makeLiveFilter("noel_cay_thong", "Noel Cây Thông", "#14532D"),
  makeLiveFilter("noel_candy", "Noel Kẹo Ngọt", "#DC2626"),
  makeLiveFilter("noel_gui_santa", "Gửi Santa", "#1D4ED8"),
  makeLiveFilter("noel_doodle", "Noel Doodle", "#D9383A"),
  makeLiveFilter("day_to_hong", "Dây Tơ Hồng", "#E91E63"),
  makeLiveFilter("khen_che", "Khen & Chê", "#4CAF50"),
  makeLiveFilter("melody_pink", "My Melody", "#FF5C99")
];

const DEFAULT_SHEET_FILTERS = [
  { title: { en: "Goofy" }, filter_ids: ["okay_wig", "influencer", "looks_maxxing", "toothless", "bye_brows"] },
  { title: { en: "Looks" }, filter_ids: ["bowling_ball", "blonde_bleached", "beard", "bob_cut", "buns", "tatted", "mohawk", "braces"] },
  { title: { en: "Celebrate" }, filter_ids: ["slimed", "princess", "disco_lights", "cash_money", "happy_birthday"] },
  { title: { en: "Cute" }, filter_ids: ["cutesy", "sticker_face", "flower_crown", "love_bug"] }
];

try {
  const json = JSON.parse(body);

  // 1. Bơm 12 Chú thích trực tiếp (tắt VPN là mất ngay)
  if (reqUrl.includes("getMomentOverlayData") && json?.result?.data) {
    const data = json.result.data;
    if (!Array.isArray(data.overlays)) data.overlays = [];
    const existingIds = new Set(data.overlays.map((o) => o && o.overlay_id));
    data.overlays = [...CUSTOM_OVERLAYS.filter((o) => !existingIds.has(o.overlay_id)), ...data.overlays];
    body = JSON.stringify(json);
  }

  // 2. Bơm 17 khung Photobooth trực tiếp vào getFilters (tắt VPN là mất ngay)
  else if (reqUrl.includes("getFilters") && json?.result?.data) {
    const data = json.result.data;
    if (!Array.isArray(data.filters)) data.filters = [];
    const existingIds = new Set(data.filters.map((f) => f && f.uid));
    data.filters = [...PHOTOBOOTH_FILTERS.filter((f) => !existingIds.has(f.uid)), ...data.filters];
    body = JSON.stringify(json);
  }

  // 3. Bật lại nút AI Filter trên mạng Việt Nam (không cần VPN Mỹ)
  else if (reqUrl.includes("firebaseremoteconfig.googleapis.com") && json?.entries) {
    const entries = json.entries;
    let filterCfg = null;
    if (typeof entries.camera_filter_config === "string") {
      try { filterCfg = JSON.parse(entries.camera_filter_config); } catch (e) {}
    }
    if (!filterCfg || typeof filterCfg !== "object") {
      filterCfg = {
        picker_filters: ["looks_maxxing", "giraffe", "blonde_bleached"],
        remote_filters: [],
        promo: { uid: "us_rollout", title: { en: "Add a Look" } },
        sheet_filters: DEFAULT_SHEET_FILTERS
      };
    }
    if (!Array.isArray(filterCfg.sheet_filters) || filterCfg.sheet_filters.length === 0) {
      filterCfg.sheet_filters = DEFAULT_SHEET_FILTERS;
    }
    filterCfg.show_filter_button = true;
    filterCfg.sheet_enabled = true;
    filterCfg.allows_custom_filters = true;
    entries.camera_filter_config = JSON.stringify(filterCfg);

    entries.camera_styles_enabled = "true";
    entries.beta_features_enabled = "true";
    entries.link_caption_link_enabled = "true";
    entries.music_caption_enabled = "true";
    entries.music_caption_song_preview_enabled = "true";
    body = JSON.stringify(json);
  }
} catch (e) {}

$done({ body });
