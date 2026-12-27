/***********************************************
> Locket Gold, AI Filter, Photobooth & Captions (v6.1.1)
> Chạy độc lập mạng VN — không cần node Mỹ.
***********************************************/

var RENDER_BASE = "https://locket-photobooth.onrender.com";
var AI_ICON_BASE = "https://chunn-suite.leo-vance-lab10.workers.dev";
var AI_ASSET_VERSION = "2.2.73";

function parseJsonSafe(str) {
  if (!str || typeof str !== "string") return null;
  try {
    var parsed = JSON.parse(str);
    return (parsed && typeof parsed === "object" && !Array.isArray(parsed)) ? parsed : null;
  } catch (e) {
    return null;
  }
}

function mergeJsonEntry(existingStr, patchObj) {
  var base = parseJsonSafe(existingStr) || {};
  return JSON.stringify(Object.assign({}, base, patchObj));
}

function mergeItems(existing, additions) {
  var merged = [];
  var indexes = Object.create(null);
  (Array.isArray(existing) ? existing : []).concat(additions).forEach(function (item) {
    var id = item && typeof item === "object" ? (item.uid || item.id) : item;
    var key = typeof id + ":" + (id == null ? JSON.stringify(item) : String(id));
    if (Object.prototype.hasOwnProperty.call(indexes, key)) {
      var prior = merged[indexes[key]];
      if (prior && item && Array.isArray(prior.filter_ids) && Array.isArray(item.filter_ids)) {
        merged[indexes[key]] = Object.assign({}, prior, { filter_ids: mergeItems(prior.filter_ids, item.filter_ids) });
      }
      return;
    }
    indexes[key] = merged.length;
    if (item && typeof item === "object" && Array.isArray(item.filter_ids)) {
      item = Object.assign({}, item, { filter_ids: mergeItems(item.filter_ids, []) });
    }
    merged.push(item);
  });
  return merged;
}

var MY_PB_ITEMS = [
  ["hpu2_red", "HPU2 Đỏ", ["#991B1B", "#FCA5A5"]],
  ["hpu2_pink", "HPU2 Hồng", ["#E11D48", "#FBCFE8"]],
  ["hpu2_single", "Khung HPU2", ["#B91C1C", "#FECACA"]],
  ["tet_an_khang", "Tết An Khang", ["#B91C1C", "#FDE68A"]],
  ["tet_ao_dai", "Sắc Son Áo Dài", ["#065F46", "#A7F3D0"]],
  ["tet_meo_dao", "Mèo Hoa Đào", ["#E11D48", "#FFE4E6"]],
  ["tet_meo_lixi", "Mèo Đỏ Lì Xì", ["#991B1B", "#FDE68A"]],
  ["tet_mua_lan", "Tết Múa Lân", ["#B91C1C", "#FDBA74"]],
  ["vang_trang_ngot_ngao", "Vầng Trăng", ["#1E3A8A", "#BFDBFE"]],
  ["noel_santa", "Noel Santa", ["#991B1B", "#FECACA"]],
  ["noel_cay_thong", "Noel Cây Thông", ["#14532D", "#BBF7D0"]],
  ["noel_candy", "Noel Kẹo Ngọt", ["#DC2626", "#FFE4E6"]],
  ["noel_gui_santa", "Gửi Santa", ["#1D4ED8", "#DBEAFE"]],
  ["noel_doodle", "Noel Doodle", ["#D9383A", "#FEE2E2"]],
  ["day_to_hong", "Dây Tơ Hồng", ["#E91E63", "#FBCFE8"]],
  ["khen_che", "Khen & Chê", ["#4CAF50", "#DCFCE7"]],
  ["melody_pink", "My Melody", ["#FF5C99", "#FCE7F3"]]
];

var MY_PB_GROUPS = [
  { id: "group_hpu2", title: { vi: "HPU2 🎓", en: "HPU2 🎓" }, filter_ids: ["hpu2_red", "hpu2_pink", "hpu2_single"] },
  { id: "group_pb_tet", title: { vi: "Photobooth Tết 🧧", en: "Tet Photobooth 🧧" }, filter_ids: ["tet_an_khang", "tet_ao_dai", "tet_meo_dao", "tet_meo_lixi", "tet_mua_lan"] },
  { id: "group_pb_noel", title: { vi: "Noel & Lễ Hội 🎄", en: "Noel & Holiday 🎄" }, filter_ids: ["vang_trang_ngot_ngao", "noel_santa", "noel_cay_thong", "noel_candy", "noel_gui_santa", "noel_doodle"] },
  { id: "group_pb_trend", title: { vi: "Ghép Đôi & Trend ✨", en: "Couple & Trend ✨" }, filter_ids: ["day_to_hong", "khen_che", "melody_pink"] }
];

var PB_THUMB_AI_IDS = {
  ai_lop_truong: 1, ai_shipper_cam: 1, ai_bac_si: 1, ai_phi_cong: 1, ai_dau_bep: 1, ai_chu_tich: 1, ai_giai_bai_tap: 1,
  ai_viet_phuc: 1, ai_co_trang: 1, ai_phi_hanh_gia: 1, ai_cuoi_han: 1, ai_em_be_5t: 1, ai_om_meo: 1,
  ai_anh_the_han: 1, ai_tuyet_seoul: 1, ai_hoi_an: 1, ai_ghibli: 1, ai_cyberpunk: 1,
  ai_season_snow: 1, ai_season_rain: 1, ai_season_autumn: 1, ai_season_storm: 1,
  ai_season_sunny: 1, ai_season_sunrise: 1, ai_season_sunset: 1, ai_season_rainbow: 1,
  ai_tiktok_lego: 1, ai_tiktok_3d_cartoon: 1, ai_tiktok_polaroid_hang: 1, ai_tiktok_ria_mep: 1,
  ai_tiktok_mat_na: 1, ai_tiktok_newyear_2027: 1, ai_outfit_hot_rac: 1, ai_outfit_bo_cam: 1
};

var AI_ITEMS = [
  ["ai_idol_domixi", "Độ Mixi", ["#334155", "#E2E8F0"]],
  ["ai_idol_jack", "Jack - J97", ["#EF4444", "#FEE2E2"]],
  ["ai_idol_sontung", "Sơn Tùng M-TP", ["#F59E0B", "#FEF3C7"]],
  ["ai_idol_atus", "Anh Tú Atus", ["#38BDF8", "#E0F2FE"]],
  ["ai_idol_lyly", "LyLy", ["#F472B6", "#FCE7F3"]],
  ["ai_idol_phuongly", "Phương Ly", ["#FB7185", "#FFE4E6"]],
  ["ai_idol_tlinh", "tlinh", ["#C084FC", "#F3E8FF"]],
  ["ai_idol_hieuthuhai", "HIEUTHUHAI", ["#0EA5E9", "#E0F2FE"]],
  ["ai_idol_quanghung", "Quang Hùng MasterD", ["#FBBF24", "#FEF3C7"]],
  ["ai_idol_rhyder", "RHYDER", ["#6366F1", "#E0E7FF"]],
  ["ai_idol_denvau", "Đen Vâu", ["#78716C", "#E7E5E4"]],
  ["ai_idol_gdragon", "G-Dragon", ["#EF4444", "#FEE2E2"]],
  ["ai_idol_lisa", "Lisa (BLACKPINK)", ["#EC4899", "#FCE7F3"]],
  ["ai_idol_jennie", "Jennie (BLACKPINK)", ["#F43F5E", "#FFE4E6"]],
  ["ai_idol_rose", "Rosé (BLACKPINK)", ["#FB7185", "#FCE7F3"]],
  ["ai_idol_messi", "Lionel Messi", ["#38BDF8", "#E0F2FE"]],
  ["ai_idol_ronaldo", "Cristiano Ronaldo", ["#F59E0B", "#FEF3C7"]],
  ["ai_idol_neymar", "Neymar Jr", ["#EAB308", "#FEF9C3"]],
  ["ai_idol_eimi_fukada", "Eimi Fukada", ["#D6AC77", "#F6E8D7"]],
  ["ai_idol_shigeo_tokuda", "Shigeo Tokuda", ["#D6AC77", "#F6E8D7"]],
  ["ai_idol_isaac", "Isaac", ["#D6AC77", "#F6E8D7"]],
  ["ai_idol_bich_phuong", "Bích Phương", ["#D6AC77", "#F6E8D7"]],
  ["ai_idol_amee", "AMEE", ["#D6AC77", "#F6E8D7"]],
  ["ai_idol_truong_giang", "Trường Giang", ["#D6AC77", "#F6E8D7"]],
  ["ai_idol_sora_aoi", "Sora Aoi", ["#D6AC77", "#F6E8D7"]],
  ["ai_idol_yui_hatano", "Yui Hatano", ["#D6AC77", "#F6E8D7"]],
  ["ai_idol_do_kyung_soo", "Do Kyung Soo", ["#6366F1", "#E0E7FF"]],
  ["ai_idol_wren_evans", "Wren Evans", ["#EF4444", "#CBD5E1"]],
  ["ai_idol_duong_domic", "Dương Domic", ["#2563EB", "#93C5FD"]],
  ["ai_idol_faker", "Faker", ["#FACC15", "#0F172A"]],
  ["ai_idol_soobin", "SOOBIN", ["#F8FAFC", "#CBD5E1"]],
  ["ai_idol_billie_eilish", "Billie Eilish", ["#F9CE67", "#E7E5E4"]],
  ["ai_idol_justin_bieber", "Justin Bieber", ["#F9CE67", "#E7E5E4"]],
  ["ai_idol_taylor_swift", "Taylor Swift", ["#F9CE67", "#E7E5E4"]],
  ["ai_idol_lamine_yamal", "Lamine Yamal", ["#F9CE67", "#E7E5E4"]],
  ["ai_idol_wonyoung", "Wonyoung (IVE)", ["#F9CE67", "#E7E5E4"]],
  ["ai_idol_cha_eunwoo", "Cha Eun-woo", ["#F9CE67", "#E7E5E4"]],
  ["ai_idol_taehyung", "V (Taehyung)", ["#F9CE67", "#E7E5E4"]],
  ["ai_idol_jungkook", "Jungkook (BTS)", ["#F9CE67", "#E7E5E4"]],
  ["ai_jersey_bayern", "Bayern Munich", ["#DC052D", "#F87171"]],
  ["ai_jersey_vietnam", "Đội Tuyển Việt Nam", ["#DA251D", "#FFCD00"]],
  ["ai_jersey_liverpool", "Liverpool", ["#C0392B", "#E74C3C"]],
  ["ai_jersey_mancity", "Manchester City", ["#3498DB", "#5DADE2"]],
  ["ai_jersey_manutd", "Manchester United", ["#C0392B", "#E74C3C"]],
