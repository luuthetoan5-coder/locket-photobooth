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
  if (emoji) {
    data.icon = { data: emoji, type: "emoji" };
  }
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

const PHOTOBOOTH_FRAMES = [
  { id: "hpu2_red", name: "Photobooth HPU2 Đỏ" },
  { id: "hpu2_pink", name: "Photobooth HPU2 Hồng" },
  { id: "hpu2_single", name: "Khung HPU2 Đơn" },
  { id: "tet_an_khang", name: "Tết An Khang Hoa" },
  { id: "tet_ao_dai", name: "Sắc Son Áo Dài 4 Ô" },
  { id: "tet_meo_dao", name: "Tết Mèo Hoa Đào" },
  { id: "tet_meo_lixi", name: "Tết Mèo Đỏ Lì Xì" },
  { id: "tet_mua_lan", name: "Tết Múa Lân 4 Ô" },
  { id: "vang_trang_ngot_ngao", name: "Vầng Trăng Ngọt Ngào" },
  { id: "noel_santa", name: "Noel Ho Ho Ho Santa" },
  { id: "noel_cay_thong", name: "Noel Cây Thông" },
  { id: "noel_candy", name: "Noel Kẹo Ngọt Candy" },
  { id: "noel_gui_santa", name: "Noel Gửi Santa" },
  { id: "noel_doodle", name: "Noel Doodle Cute" },
  { id: "day_to_hong", name: "Dây Tơ Hồng Định Mệnh" },
  { id: "khen_che", name: "Khen & Chê" },
  { id: "melody_pink", name: "My Melody Nơ Hồng" }
];

try {
  const json = JSON.parse(body);

  // 1. Bơm 12 Chú thích vào getMomentOverlayData
  if (reqUrl.includes("getMomentOverlayData") && json?.result?.data) {
    const data = json.result.data;
    if (!Array.isArray(data.overlays)) data.overlays = [];
    const existingIds = new Set(data.overlays.map((o) => o && o.overlay_id));
    const toAdd = CUSTOM_OVERLAYS.filter((o) => !existingIds.has(o.overlay_id));
    data.overlays = [...toAdd, ...data.overlays];
    body = JSON.stringify(json);
  }

  // 2. Bơm 17 khung Photobooth PNG vào getFilters
  else if (reqUrl.includes("getFilters") && json?.result?.data) {
    const data = json.result.data;
    if (!Array.isArray(data.filters)) data.filters = [];
    const existingIds = new Set(data.filters.map((f) => f && (f.id || f.filter_id)));
    const injected = PHOTOBOOTH_FRAMES
      .filter((f) => !existingIds.has(f.id))
      .map((f, idx) => {
        const thumb = `${RENDER_BASE}/frames/${f.id}.png?thumb=1`;
        const full = `${RENDER_BASE}/frames/${f.id}.png`;
        return {
          id: f.id,
          filter_id: f.id,
          name: f.name,
          title: f.name,
          prompt: `photobooth:${f.id}`,
          icon_url: thumb,
          thumbnail_url: thumb,
          preview_url: full,
          image_url: full,
          frame_url: full,
          status: "ready",
          is_custom: true,
          sort_order: idx + 1
        };
      });
    data.filters = [...injected, ...data.filters];
    body = JSON.stringify(json);
  }

  // 3. Dự phòng Firebase Remote Config
  else if (reqUrl.includes("firebaseremoteconfig.googleapis.com") && json?.entries) {
    json.entries.beta_features_enabled = "true";
    json.entries.link_caption_link_enabled = "true";
    json.entries.music_caption_enabled = "true";
    json.entries.music_caption_song_preview_enabled = "true";
    body = JSON.stringify(json);
  }
} catch (e) {}

$done({ body });
