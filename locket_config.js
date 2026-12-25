const RENDER_BASE = "https://locket-photobooth.onrender.com";
const reqUrl = ($request &&$request.url) || "";
let body = ($response &&$response.body) || "";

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
  makeRemoteFilter("tet_an_k
