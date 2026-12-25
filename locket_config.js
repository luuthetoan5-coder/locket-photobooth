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

function makeRemoteFilter(uid, name, color) {
  return {
    uid,
    name,
    prompt: "backend",
    style: "cutout",
    colors: [color || "#18181B"],
    icon: { url: `${RENDER_BASE}/frames/${uid}.png?thumb=1` },
    overlay: true,
    overlay_image_url: `${RENDER_BASE}/frames/${uid}.png`
  };
}

const PHOTOBOOTH_REMOTE_FILTERS = [
  makeRemoteFilter("hpu2_red", "HPU2 Đỏ", "#991B1B"),
  makeRemoteFilter("hpu2_pink", "HPU2 Hồng", "#E11D48"),
  makeRemoteFilter("hpu2_single", "Khung HPU2", "#B91C1C"),
  makeRemoteFilter("tet_an_khang", "Tết An Khang", "#B91C1C"),
  makeRemoteFilter("tet_ao_dai", "Sắc Son Áo Dài", "#065F46"),
  makeRemoteFilter("tet_meo_dao", "Mèo Hoa Đào", "#E11D48"),
  makeRemoteFilter("tet_meo_lixi", "Mèo Đỏ Lì Xì", "#991B1B"),
  makeRemoteFilter("tet_mua_lan", "Tết Múa Lân", "#B91C1C"),
  makeRemoteFilter("vang_trang_ngot_ngao", "Vầng Trăng", "#1E3A8A"),
  makeRemoteFilter("noel_santa", "Noel Santa", "#991B1B"),
  makeRemoteFilter("noel_cay_thong", "Noel Cây Thông", "#14532D"),
  makeRemoteFilter("noel_candy", "Noel Kẹo Ngọt", "#DC2626"),
  makeRemoteFilter("noel_gui_santa", "Gửi Santa", "#1D4ED8"),
  makeRemoteFilter("noel_doodle", "Noel Doodle", "#D9383A"),
  makeRemoteFilter("day_to_hong", "Dây Tơ Hồng", "#E91E63"),
  makeRemoteFilter("khen_che", "Khen & Chê", "#4CAF50"),
  makeRemoteFilter("melody_pink", "My Melody", "#FF5C99")
];

const PHOTOBOOTH_SECTIONS = [
  { title: { en: "HPU2", vi: "HPU2" }, filter_ids: ["hpu2_red", "hpu2_pink", "hpu2_single"] },
  { title: { en: "Photobooth Tết 🧧", vi: "Photobooth Tết 🧧" }, filter_ids: ["tet_an_khang", "tet_ao_dai", "tet_meo_dao", "tet_meo_lixi", "tet_mua_lan"] },
  { title: { en: "Noel & Lễ Hội 🎄", vi: "Noel & Lễ Hội 🎄" }, filter_ids: ["vang_trang_ngot_ngao", "noel_santa", "noel_cay_thong", "noel_candy", "noel_gui_santa", "noel_doodle"] },
  { title: { en: "Ghép Đôi & Trend ✨", vi: "Ghép Đôi & Trend ✨" }, filter_ids: ["day_to_hong", "khen_che", "melody_pink"] }
];

const DEFAULT_SHEET_FILTERS = [
  { title: { en: "Goofy" }, filter_ids: ["okay_wig", "influencer", "looks_maxxing", "toothless", "bye_brows"] },
  { title: { en: "Looks" }, filter_ids: ["bowling_ball", "blonde_bleached", "beard", "bob_cut", "buns", "tatted", "mohawk", "braces"] },
  { title: { en: "Celebrate" }, filter_ids: ["slimed", "princess", "disco_lights", "cash_money", "happy_birthday"] },
  { title: { en: "Cute" }, filter_ids: ["cutesy", "sticker_face", "flower_crown", "love_bug"] }
];

try {
  const json = JSON.parse(body);

  // 1. Bơm 12 Chú thích vào getMomentOverlayData
  if (reqUrl.includes("getMomentOverlayData") && json?.result?.data) {
    const data = json.result.data;
    if (!Array.isArray(data.overlays)) data.overlays = [];
    const existingIds = new Set(data.overlays.map((o) => o && o.overlay_id));
    data.overlays = [...CUSTOM_OVERLAYS.filter((o) => !existingIds.has(o.overlay_id)), ...data.overlays];
    body = JSON.stringify(json);
  }

  // 2. Firebase Remote Config: 17 khung Photobooth + Mở khóa quay video 30s trực tiếp không cần VPN Mỹ
  else if (reqUrl.includes("firebaseremoteconfig.googleapis.com") && json?.entries) {
    const entries = json.entries;
    let filterCfg = null;
    if (typeof entries.camera_filter_config === "string") {
      try { filterCfg = JSON.parse(entries.camera_filter_config); } catch (e) {}
    }
    if (!filterCfg || typeof filterCfg !== "object") {
      filterCfg = {
        picker_filters: ["tet_meo_lixi", "hpu2_red", "melody_pink"],
        remote_filters: [],
        promo: { uid: "photobooth_custom", title: { en: "Photobooth", vi: "Photobooth" } },
        sheet_filters: DEFAULT_SHEET_FILTERS
      };
    }

    const oldRemotes = Array.isArray(filterCfg.remote_filters) ? filterCfg.remote_filters : [];
    const oldRemoteIds = new Set(oldRemotes.map((r) => r && r.uid));
    filterCfg.remote_filters = [
      ...PHOTOBOOTH_REMOTE_FILTERS.filter((r) => !oldRemoteIds.has(r.uid)),
      ...oldRemotes
    ];

    const oldSheets = Array.isArray(filterCfg.sheet_filters) && filterCfg.sheet_filters.length > 0
      ? filterCfg.sheet_filters
      : DEFAULT_SHEET_FILTERS;
    filterCfg.sheet_filters = [...PHOTOBOOTH_SECTIONS, ...oldSheets];
    filterCfg.picker_filters = ["tet_meo_lixi", "hpu2_red", "melody_pink"];
    filterCfg.show_filter_button = true;
    filterCfg.sheet_enabled = true;
    filterCfg.open_sheet_immediately = true;
    filterCfg.allows_custom_filters = true;

    entries.camera_filter_config = JSON.stringify(filterCfg);
    entries.camera_styles_enabled = "true";
    entries.link_caption_link_enabled = "true";
    entries.music_caption_enabled = "true";
    entries.music_caption_song_preview_enabled = "true";

    // Mở khóa quay video 30 giây (cả đơn vị giây lẫn mili-giây)
    entries.max_video_duration = "30";
    entries.max_video_duration_seconds = "30";
    entries.max_video_duration_sec = "30";
    entries.max_video_duration_ms = "30000";
    entries.gold_max_video_duration = "30";
    entries.gold_max_video_duration_seconds = "30";
    entries.gold_max_video_duration_ms = "30000";
    entries.video_max_duration = "30";
    entries.video_max_duration_seconds = "30";
    entries.video_max_duration_ms = "30000";
    entries.max_video_length = "30";
    entries.max_recording_duration = "30";
    entries.video_duration_limit = "30";
    entries.gold_video_duration = "30";
    entries.long_video_enabled = "true";

    // Nếu Firebase trả về object camera_config / video_config có chứa giới hạn 5s -> ép lên 30s
    for (const key of Object.keys(entries)) {
      if (typeof entries[key] === "string" && /video|duration|record|camera/i.test(key) && key !== "camera_filter_config") {
        if (entries[key] === "5" || entries[key] === "3" || entries[key] === "10" || entries[key] === "15") {
          entries[key] = "30";
        } else if (entries[key] === "5000" || entries[key] === "3000" || entries[key] === "10000" || entries[key] === "15000") {
          entries[key] = "30000";
        }
      }
    }

    body = JSON.stringify(json);
  }
} catch (e) {}

$done({ body });
