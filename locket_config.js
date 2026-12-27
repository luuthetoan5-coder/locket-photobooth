/***********************************************
> Locket Gold, AI Filter, Photobooth & Captions (v6.1.2)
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
  var listA = Array.isArray(existing) ? existing : [];
  var listB = Array.isArray(additions) ? additions : [];
  listA.concat(listB).forEach(function (item) {
    if (item === undefined || item === null) return;
    var id = (typeof item === "object") ? (item.uid || item.id) : item;
    var key = typeof id + ":" + (id == null ? JSON.stringify(item) : String(id));
    if (Object.prototype.hasOwnProperty.call(indexes, key)) {
      var prior = merged[indexes[key]];
      if (prior && typeof prior === "object" && typeof item === "object" && Array.isArray(prior.filter_ids) && Array.isArray(item.filter_ids)) {
        merged[indexes[key]] = Object.assign({}, prior, { filter_ids: mergeItems(prior.filter_ids, item.filter_ids) });
      }
      return;
    }
    indexes[key] = merged.length;
    if (typeof item === "object" && Array.isArray(item.filter_ids)) {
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
  ["ai_jersey_realmadrid", "Real Madrid", ["#FACC15", "#FEF08A"]],
  ["ai_jersey_portugal", "Bồ Đào Nha", ["#F9CE67", "#E7E5E4"]],
  ["ai_jersey_argentina", "Argentina", ["#F9CE67", "#E7E5E4"]],
  ["ai_jersey_alnassr", "Al Nassr", ["#F9CE67", "#E7E5E4"]],
  ["ai_jersey_intermiami", "Inter Miami", ["#F9CE67", "#E7E5E4"]],
  ["ai_jersey_juventus", "Juventus", ["#F9CE67", "#E7E5E4"]],
  ["ai_jersey_psg", "PSG · Phở Sài Gòn", ["#F9CE67", "#E7E5E4"]],
  ["ai_jersey_tottenham", "Tottenham", ["#F9CE67", "#E7E5E4"]],
  ["ai_jersey_chelsea", "Chelsea · Chè Xanh", ["#F9CE67", "#E7E5E4"]],
  ["ai_jersey_arsenal", "Arsenal · Phấn Đào", ["#F9CE67", "#E7E5E4"]],
  ["ai_jersey_barcelona", "Barcelona · Bà Xã", ["#F9CE67", "#E7E5E4"]],
  ["ai_grab", "Tài Xế Grab", ["#00B14F", "#DCFCE7"]],
  ["ai_be", "Tài Xế Be", ["#FACC15", "#FEF9C3"]],
  ["ai_xanhsm", "Tài Xế Xanh SM", ["#06B6D4", "#CFFAFE"]],
  ["ai_sansale", "Chiến Thần Săn Sale", ["#F97316", "#FFEDD5"]],
  ["ai_barista", "Barista Hệ Chill", ["#10B981", "#D1FAE5"]],
  ["ai_it_pro", "Thần Đồng IT", ["#6366F1", "#E0E7FF"]],
  ["ai_idol_live", "Idol Triệu View", ["#EC4899", "#FCE7F3"]],
  ["ai_congchua", "Công Chúa Phòng Trọ", ["#F472B6", "#FDF2F8"]],
  ["ai_hoangtu", "Hoàng Tử Kí Túc Xá", ["#F59E0B", "#FEF3C7"]],
  ["ai_dapan", "Đáp Án Trắc Nghiệm", ["#22C55E", "#DCFCE7"]],
  ["ai_xemque", "Xem Quẻ Hôm Nay", ["#EF4444", "#FEE2E2"]],
  ["ai_new_film_flash", "Film Flash 1999", ["#D6AC77", "#F6E8D7"]],
  ["ai_new_studio_clean", "Studio Tự Nhiên", ["#D6AC77", "#F6E8D7"]],
  ["ai_new_polaroid_memory", "Kỷ Niệm Polaroid", ["#D6AC77", "#F6E8D7"]],
  ["ai_new_tet_ao_dai", "Áo Dài Du Xuân", ["#D6AC77", "#F6E8D7"]],
  ["ai_new_graduation", "Ngày Tốt Nghiệp", ["#D6AC77", "#F6E8D7"]],
  ["ai_new_toy_box", "Figure Hộp Đồ Chơi", ["#D6AC77", "#F6E8D7"]],
  ["ai_new_desk_figure", "Figure Để Bàn", ["#D6AC77", "#F6E8D7"]],
  ["ai_new_plush_self", "Phiên Bản Thú Bông", ["#D6AC77", "#F6E8D7"]],
  ["ai_new_clay_avatar", "Chân Dung Đất Sét", ["#D6AC77", "#F6E8D7"]],
  ["ai_lop_truong", "Lốp Trưởng 🛞", ["#FACC15", "#1F2937"]],
  ["ai_shipper_cam", "Shipper Cam 🧡", ["#F97316", "#FFEDD5"]],
  ["ai_bac_si", "Bác Sĩ K-Drama", ["#0EA5E9", "#E0F2FE"]],
  ["ai_phi_cong", "Cơ Trưởng Hàng Không", ["#1E3A8A", "#FEF08A"]],
  ["ai_dau_bep", "Đầu Bếp 5 Sao", ["#DC2626", "#FEE2E2"]],
  ["ai_chu_tich", "Chủ Tịch CEO", ["#27272A", "#FACC15"]],
  ["ai_giai_bai_tap", "Giải Bài Tập 📚", ["#4F46E5", "#E0E7FF"]],
  ["ai_viet_phuc", "Việt Phục Nhật Bình", ["#B91C1C", "#FDE68A"]],
  ["ai_co_trang", "Cổ Trang Tiên Hiệp", ["#0D9488", "#CCFBF1"]],
  ["ai_phi_hanh_gia", "Phi Hành Gia", ["#581C87", "#38BDF8"]],
  ["ai_cuoi_han", "Ảnh Cưới Studio Hàn", ["#F472B6", "#FCE7F3"]],
  ["ai_em_be_5t", "Em Bé 5 Tuổi", ["#FB923C", "#F472B6"]],
  ["ai_om_meo", "Ôm Mèo Anh Lông Ngắn", ["#A8A29E", "#F5F5F4"]],
  ["ai_anh_the_han", "Ảnh Thẻ Hàn Quốc", ["#38BDF8", "#DBEAFE"]],
  ["ai_tuyet_seoul", "Tuyết Đầu Mùa Seoul", ["#60A5FA", "#3730A3"]],
  ["ai_hoi_an", "Đêm Đèn Lồng Hội An", ["#1E3A8A", "#F59E0B"]],
  ["ai_ghibli", "Hoạt Hình Ghibli", ["#38BDF8", "#22C55E"]],
  ["ai_cyberpunk", "Cyberpunk Neon", ["#06B6D4", "#C026D3"]],
  ["ai_season_snow", "Tuyết rơi ❄️", ["#BAE6FD", "#38BDF8"]],
  ["ai_season_rain", "Mưa rơi 💧", ["#60A5FA", "#1D4ED8"]],
  ["ai_season_autumn", "Lá mùa thu 🍁", ["#FB923C", "#DC2626"]],
  ["ai_season_storm", "Trời giông bão ⛈️", ["#475569", "#1E293B"]],
  ["ai_season_sunny", "Nắng cực ☀️", ["#FDE047", "#38BDF8"]],
  ["ai_season_sunrise", "Bình minh 🌅", ["#FDBA74", "#F472B6"]],
  ["ai_season_sunset", "Hoàng hôn 🌇", ["#FB923C", "#7C2D12"]],
  ["ai_season_rainbow", "Cầu vồng 🌈", ["#F472B6", "#38BDF8"]],
  ["ai_tiktok_lego", "Nhân vật Lego 🧱", ["#FACC15", "#EF4444"]],
  ["ai_tiktok_3d_cartoon", "Hoạt hình 3D 🎬", ["#A78BFA", "#38BDF8"]],
  ["ai_tiktok_polaroid_hang", "Polaroid treo ảnh 📸", ["#FDE68A", "#78350F"]],
  ["ai_tiktok_ria_mep", "Ria Mép 🥸", ["#94A3B8", "#334155"]],
  ["ai_tiktok_mat_na", "Mặt Nạ Lông Vũ 🎭", ["#1E1B4B", "#C084FC"]],
  ["ai_tiktok_newyear_2027", "Năm Mới 2027 🧧", ["#EF4444", "#FACC15"]],
  ["ai_outfit_hot_rac", "Đồ Hót Rác 💚", ["#10B981", "#065F46"]],
  ["ai_outfit_bo_cam", "Bộ Màu Cam 🧡", ["#F97316", "#C2410C"]]
];

var AI_GROUPS = [
  { id: "group_ai_seasonal", title: { vi: "Hiệu Ứng Theo Mùa 🌦️", en: "Seasonal Effects 🌦️" }, filter_ids: ["ai_season_snow", "ai_season_rain", "ai_season_autumn", "ai_season_storm", "ai_season_sunny", "ai_season_sunrise", "ai_season_sunset", "ai_season_rainbow"] },
  { id: "group_ai_tiktok", title: { vi: "Trend TikTok AI 🔥", en: "TikTok Trend AI 🔥" }, filter_ids: ["ai_lop_truong", "ai_tiktok_lego", "ai_tiktok_3d_cartoon", "ai_tiktok_polaroid_hang", "ai_new_toy_box", "ai_tiktok_ria_mep", "ai_tiktok_mat_na", "ai_tiktok_newyear_2027"] },
  { id: "group_ai_outfit", title: { vi: "Trang Phục AI 👔", en: "AI Outfits 👔" }, filter_ids: ["ai_grab", "ai_shipper_cam", "ai_be", "ai_xanhsm", "ai_outfit_hot_rac", "ai_outfit_bo_cam", "ai_bac_si", "ai_phi_cong", "ai_dau_bep", "ai_chu_tich"] },
  { id: "group_vn_career", title: { vi: "Học Đường & Hệ Chill 🛵", en: "Campus & Chill 🛵" }, filter_ids: ["ai_giai_bai_tap", "ai_sansale", "ai_barista", "ai_it_pro", "ai_idol_live"] },
  { id: "group_vn_fun", title: { vi: "Biến Hình, Cổ Trang & Quiz AI 🎭", en: "Transform & Fun AI 🎭" }, filter_ids: ["ai_viet_phuc", "ai_co_trang", "ai_phi_hanh_gia", "ai_cuoi_han", "ai_em_be_5t", "ai_om_meo", "ai_congchua", "ai_hoangtu", "ai_dapan", "ai_xemque"] },
  { id: "group_ai_studio", title: { vi: "AI Studio, Aesthetic & Hoạt Hình ✨", en: "AI Studio & Anime ✨" }, filter_ids: ["ai_anh_the_han", "ai_tuyet_seoul", "ai_hoi_an", "ai_ghibli", "ai_cyberpunk", "ai_new_film_flash", "ai_new_studio_clean", "ai_new_polaroid_memory", "ai_new_tet_ao_dai", "ai_new_graduation", "ai_new_desk_figure", "ai_new_plush_self", "ai_new_clay_avatar"] },
  { id: "group_idol", title: { vi: "Chụp Cùng Idol ⭐", en: "Take Photo With Idol ⭐" }, filter_ids: ["ai_idol_domixi", "ai_idol_jack", "ai_idol_sontung", "ai_idol_atus", "ai_idol_lyly", "ai_idol_phuongly", "ai_idol_tlinh", "ai_idol_hieuthuhai", "ai_idol_quanghung", "ai_idol_rhyder", "ai_idol_denvau", "ai_idol_gdragon", "ai_idol_lisa", "ai_idol_jennie", "ai_idol_rose", "ai_idol_messi", "ai_idol_ronaldo", "ai_idol_neymar", "ai_idol_eimi_fukada", "ai_idol_shigeo_tokuda", "ai_idol_isaac", "ai_idol_bich_phuong", "ai_idol_amee", "ai_idol_truong_giang", "ai_idol_sora_aoi", "ai_idol_yui_hatano", "ai_idol_do_kyung_soo", "ai_idol_wren_evans", "ai_idol_duong_domic", "ai_idol_faker", "ai_idol_soobin", "ai_idol_billie_eilish", "ai_idol_justin_bieber", "ai_idol_taylor_swift", "ai_idol_lamine_yamal", "ai_idol_wonyoung", "ai_idol_cha_eunwoo", "ai_idol_taehyung", "ai_idol_jungkook"] },
  { id: "group_jerseys", title: { vi: "Áo Đấu Bóng Đá ⚽", en: "Football Jerseys" }, filter_ids: ["ai_jersey_bayern", "ai_jersey_vietnam", "ai_jersey_liverpool", "ai_jersey_mancity", "ai_jersey_manutd", "ai_jersey_realmadrid", "ai_jersey_portugal", "ai_jersey_argentina", "ai_jersey_alnassr", "ai_jersey_intermiami", "ai_jersey_juventus", "ai_jersey_psg", "ai_jersey_tottenham", "ai_jersey_chelsea", "ai_jersey_arsenal", "ai_jersey_barcelona"] }
];

var NATIVE_GROUPS = [
  { id: "group_looks", title: { vi: "Ngoại hình", en: "Looks" }, filter_ids: ["bowling_ball", "blonde_bleached", "beard", "bob_cut", "buns", "tatted", "mohawk", "braces", "bye_brows"] },
  { id: "group_celebrate", title: { vi: "Sự kiện", en: "Celebrate" }, filter_ids: ["slimed", "princess", "disco_lights", "cash_money", "happy_birthday"] },
  { id: "group_cute_native", title: { vi: "Dễ thương", en: "Cute" }, filter_ids: ["cutesy", "sticker_face", "flower_crown", "love_bug"] },
  { id: "group_costumes", title: { vi: "Trang phục", en: "Costumes" }, filter_ids: ["wedding", "cowboy_cowgirl", "giraffe", "clown"] },
  { id: "group_goofy", title: { vi: "Hài hước", en: "Goofy" }, filter_ids: ["okay_wig", "influencer", "looks_maxxing", "toothless", "bye_brows"] },
  { id: "group_holidays", title: { vi: "Lễ hội", en: "Holidays" }, filter_ids: ["easter_bunney_cutout", "easter_chick_cutout", "bearded", "leprechaun", "lucky_face", "sweet_hearts", "elf_cutout", "santa_cutout", "frosty"] }
];

var NATIVE_IDS = [
  "okay_wig", "influencer", "looks_maxxing", "toothless", "bye_brows",
  "bowling_ball", "blonde_bleached", "beard", "bob_cut", "buns",
  "tatted", "mohawk", "braces", "slimed", "princess",
  "disco_lights", "cash_money", "happy_birthday", "cutesy", "sticker_face",
  "flower_crown", "love_bug", "wedding", "cowboy_cowgirl", "giraffe",
  "clown", "easter_bunney_cutout", "easter_chick_cutout", "bearded", "leprechaun",
  "lucky_face", "sweet_hearts", "elf_cutout", "santa_cutout", "frosty"
];

function buildCameraFilterConfig(existingStr) {
  var base = parseJsonSafe(existingStr) || {};
  var remoteFilters = [];
  var pbIds = [];
  var aiIds = [];

  for (var i = 0; i < MY_PB_ITEMS.length; i++) {
    var item = MY_PB_ITEMS[i];
    var fid = item[0];
    var fname = item[1];
    var cols = item[2];
    var thumbUrl = RENDER_BASE + "/frames/" + fid + ".png?thumb=1";
    var fullUrl = RENDER_BASE + "/frames/" + fid + ".png";
    pbIds.push(fid);
    remoteFilters.push({
      uid: fid,
      id: fid,
      name: fname,
      category: "Photobooth",
      prompt: fid,
      style: "cutout",
      type: "normal",
      filterType: "cutout",
      overlay: true,
      imageUrl: thumbUrl,
      iconUrl: thumbUrl,
      overlayImageUrl: fullUrl,
      overlayImageURL: fullUrl,
      overlay_image_url: fullUrl,
      tintColor: cols[0],
      colors: cols,
      captureButtonColors: cols,
      icon: {
        url: thumbUrl,
        iconUrl: thumbUrl,
        remoteImage: thumbUrl,
        sfSymbol: "square.grid.2x2",
        symbol: "square.grid.2x2",
        emoji: ""
      },
      outputUrl: null,
      productUrl: null,
      textColor: "#FFFFFF",
      referenceImages: [],
      requires_gold: false,
      requiresGold: false,
      is_gold: false,
      isGold: false,
      unlocked: true,
      is_unlocked: true,
      isUnlocked: true,
      free: true,
      allowsTryFilter: true,
      allows_try_filter: true,
      tryButtonEnabled: true,
      try_button_enabled: true
    });
  }

  for (var j = 0; j < AI_ITEMS.length; j++) {
    var row = AI_ITEMS[j];
    var aid = row[0];
    var aname = row[1];
    var acols = row[2];
    var aIcon = ((aid.indexOf("ai_idol_") === 0 && aid !== "ai_idol_live") || aid.indexOf("ai_jersey_") === 0 || PB_THUMB_AI_IDS[aid])
      ? (AI_ICON_BASE + "/pb-thumb/" + encodeURIComponent(aid) + ".webp?v=" + AI_ASSET_VERSION)
      : (AI_ICON_BASE + "/assets/" + aid + ".png?v=" + AI_ASSET_VERSION);
    aiIds.push(aid);
    remoteFilters.push({
      uid: aid,
      id: aid,
      name: aname,
      category: "Photobooth",
      prompt: aid,
      style: "cutout",
      type: "normal",
      filterType: "cutout",
      overlay: true,
      imageUrl: aIcon,
      iconUrl: aIcon,
      overlayImageUrl: aIcon,
      overlayImageURL: aIcon,
      overlay_image_url: aIcon,
      tintColor: acols[0],
      colors: acols,
      captureButtonColors: acols,
      icon: {
        url: aIcon,
        iconUrl: aIcon,
        remoteImage: aIcon,
        sfSymbol: "sparkles",
        symbol: "sparkles",
        emoji: ""
      },
      outputUrl: null,
      productUrl: null,
      textColor: "#FFFFFF",
      referenceImages: [],
      requires_gold: false,
      requiresGold: false,
      is_gold: false,
      isGold: false,
      unlocked: true,
      is_unlocked: true,
      isUnlocked: true,
      free: true,
      allowsTryFilter: true,
      allows_try_filter: true,
      tryButtonEnabled: true,
      try_button_enabled: true
    });
  }

  var allGroups = AI_GROUPS.concat(MY_PB_GROUPS).concat(NATIVE_GROUPS);
  var allPickerIds = aiIds.concat(pbIds).concat(NATIVE_IDS);

  var mergedConfig = Object.assign({}, base, {
    allows_custom_filters: true,
    show_filter_button: true,
    sheet_enabled: true,
    open_sheet_immediately: true,
    reference_image_attachment_enabled: true,
    custom_filters_enabled: true,
    custom_filters_unlocked: true,
    custom_filter_generation_enabled: true,
    allows_custom_prompts: true,
    unlimited_custom_filters: true,
    max_custom_filters: 9999,
    custom_filter_quota: 9999,
    ai_looks_enabled: true,
    ai_filters_enabled: true,
    generative_filters_enabled: true,
    is_gold_required: false,
    gold_required: false,
    requires_gold: false,
    is_free: true,
    sheet_filters: mergeItems(allGroups, base.sheet_filters),
    sheetFilters: mergeItems(allGroups, base.sheetFilters),
    filter_groups: mergeItems(allGroups, base.filter_groups),
    filterGroups: mergeItems(allGroups, base.filterGroups),
    remoteFilters: mergeItems(remoteFilters, base.remoteFilters),
    remote_filters: mergeItems(remoteFilters, base.remote_filters),
    picker_filters: mergeItems(allPickerIds, base.picker_filters)
  });

  if (Array.isArray(base.filters)) {
    mergedConfig.filters = mergeItems(remoteFilters, base.filters);
  }
  return mergedConfig;
}

var OVERLAY_ITEMS = [
  {
    section: "🎨 General",
    items: [
      { overlay_id: "caption:standard", source: "local", caption: { type: "standard" } },
      { overlay_id: "caption:link", source: "local", caption: { type: "link" } },
      { overlay_id: "caption:review", source: "local", caption: { type: "review" } },
      { overlay_id: "caption:music", source: "local", caption: { type: "music" } },
      { overlay_id: "caption:location", source: "local", caption: { type: "location" } },
      { overlay_id: "caption:weather", source: "local", caption: { type: "weather" } },
      { overlay_id: "caption:time", source: "local", caption: { type: "time" } },
      { overlay_id: "caption:streak", source: "local", caption: { type: "streak" } },
      { overlay_id: "caption:star_sign", source: "local", caption: { type: "star_sign" } },
      { overlay_id: "caption:poll", source: "local", caption: { type: "poll" } },
      { overlay_id: "caption:color_palette", source: "local", caption: { type: "color_palette" } },
      { overlay_id: "caption:locket_count", source: "local", caption: { type: "locket_count" } },
      { overlay_id: "caption:quote", source: "local", caption: { type: "quote" }, sort_order: 10 },
      { overlay_id: "caption:breaking_news", source: "local", caption: { type: "breaking_news" }, sort_order: 11 }
    ]
  },
  {
    section: "👑 Locket VIP",
    items: [
      { overlay_id: "caption:feeling_cute", source: "remote", caption: { background: { colors: ["#F8BBD0", "#E91E63"] }, icon: { data: "🌷", type: "emoji" }, max_lines: 1, text: "Feeling Cute", localized_text: { en: "Feeling Cute", vn: "Cảm thấy dthw" }, text_color: "#FFFFFFE5", type: "static_content" } },
      { overlay_id: "caption:cu", source: "remote", caption: { background: { colors: ["#FFD6A5", "#FFF1A8", "#FFC4D6"] }, max_lines: 1, text: "Cu 🐎", text_color: "#633B24", type: "static_content" } },
      { overlay_id: "caption:tuat", source: "remote", caption: { background: { colors: ["#2C1A0E", "#5D4037", "#D7A86E"] }, icon: { data: "🐕", type: "emoji" }, max_lines: 1, text: "Tuất", text_color: "#FFFFFFE6", type: "static_content" } },
      { overlay_id: "caption:wedding_time", source: "remote", caption: { background: { colors: ["#FFE4E1", "#E73C7E"] }, icon: { data: "💍", type: "emoji" }, max_lines: 1, text: "Wedding Time!", localized_text: { en: "Wedding Time!", vn: "Đám cưới nè!" }, text_color: "#FFFFFFE6", type: "static_content" } },
      { overlay_id: "caption:cam_thay_hanh_phuc", source: "remote", caption: { background: { colors: ["#EC407A", "#F8BBD0"] }, icon: { data: "🇻🇳", type: "emoji" }, max_lines: 1, text: "Cảm thấy hạnh phúc", localized_text: { en: "Feeling Happy", vn: "Cảm thấy hạnh phúc" }, text_color: "#FFFFFFE6", type: "static_content" } },
      { overlay_id: "caption:coffee_time", source: "remote", caption: { background: { colors: ["#4E342E", "#8D6E63"] }, icon: { data: "☕", type: "emoji" }, max_lines: 1, text: "Coffee Time!", localized_text: { en: "Coffee Time!", vn: "Giờ uống cà phê!" }, text_color: "#FFFFFFE6", type: "static_content" } },
      { overlay_id: "caption:snake_vibes", source: "remote", caption: { background: { colors: ["#2E7D32", "#66BB6A"] }, icon: { data: "🐍", type: "emoji" }, max_lines: 1, text: "Snake Vibes", localized_text: { en: "Snake Vibes", vn: "Chất rắn" }, text_color: "#FFFFFFE6", type: "static_content" } },
      { overlay_id: "caption:mixue_time", source: "remote", caption: { background: { colors: ["#FFF9C4", "#F8BBD0"] }, icon: { data: "🍦", type: "emoji" }, max_lines: 1, text: "Mixue Time!", localized_text: { en: "Mixue Time!", vn: "Giờ Mixue!" }, text_color: "#000000E6", type: "static_content" } },
      { overlay_id: "caption:locket_time", source: "remote", caption: { background: { colors: ["#ECEFF1", "#B3E5FC"] }, icon: { data: "📷", type: "emoji" }, max_lines: 1, text: "Locket Time!", text_color: "#000000E6", type: "static_content" } },
      { overlay_id: "caption:cinema_time", source: "remote", caption: { background: { colors: ["#1A237E", "#455A64"] }, icon: { data: "🎬", type: "emoji" }, max_lines: 1, text: "Cinema Time!", text_color: "#FFFFFFE6", type: "static_content" } },
      { overlay_id: "caption:dating_time", source: "remote", caption: { background: { colors: ["#E91E63", "#F44336"] }, icon: { data: "💕", type: "emoji" }, max_lines: 1, text: "Dating Time!", text_color: "#FFFFFFE6", type: "static_content" } },
      { overlay_id: "caption:graduation_day", source: "remote", caption: { background: { colors: ["#1A237E", "#283593"] }, icon: { data: "🎓", type: "emoji" }, max_lines: 1, text: "Happy Graduation Day!", localized_text: { en: "Happy Graduation Day!", vn: "Chúc mừng tốt nghiệp!" }, text_color: "#FFFFFFE6", type: "static_content" } },
      { overlay_id: "caption:shopping_time", source: "remote", caption: { background: { colors: ["#B3E5FC", "#FFFFFF"] }, icon: { data: "🛍️", type: "emoji" }, max_lines: 1, text: "Shopping Time!", localized_text: { en: "Shopping Time!", vn: "Giờ mua sắm!" }, text_color: "#000000E6", type: "static_content" } },
      { overlay_id: "caption:dinner_time", source: "remote", caption: { background: { colors: ["#FFCCBC", "#FF8A80"] }, icon: { data: "🍽️", type: "emoji" }, max_lines: 1, text: "Dinner Time!", localized_text: { en: "Dinner Time!", vn: "Giờ ăn tối!" }, text_color: "#FFFFFFE6", type: "static_content" } },
      { overlay_id: "caption:chilling_time", source: "remote", caption: { background: { colors: ["#E1BEE7", "#F8BBD0"] }, icon: { data: "🌴", type: "emoji" }, max_lines: 1, text: "Chilling Time!", localized_text: { en: "Chilling Time!", vn: "Giờ thư giãn!" }, text_color: "#FFFFFFE6", type: "static_content" } }
    ]
  },
  {
    section: "☑️ Tích Xanh",
    items: [
      { overlay_id: "caption:tick_verified", source: "remote", caption: { background: { colors: ["#0B1220", "#1E293B"] }, icon: { data: "checkmark.seal.fill", type: "sf_symbol" }, max_lines: 1, text: "Đã xác minh", text_color: "#38BDF8", type: "static_content" } },
      { overlay_id: "caption:tick_real", source: "remote", caption: { background: { colors: ["#F8FAFC", "#E2E8F0"] }, icon: { data: "checkmark.seal.fill", type: "sf_symbol" }, max_lines: 1, text: "Chính chủ, không phải fake", text_color: "#2563EB", type: "static_content" } },
      { overlay_id: "caption:tick_authentic", source: "remote", caption: { background: { colors: ["#0F172A", "#1E3A8A"] }, icon: { data: "checkmark.seal.fill", type: "sf_symbol" }, max_lines: 1, text: "Người thật việc thật", text_color: "#60A5FA", type: "static_content" } },
      { overlay_id: "caption:tick_pretty", source: "remote", caption: { background: { colors: ["#090D16", "#111827"] }, icon: { data: "checkmark.seal.fill", type: "sf_symbol" }, max_lines: 1, text: "Đẹp đã được kiểm chứng", text_color: "#38BDF8", type: "static_content" } },
      { overlay_id: "caption:tick_crush", source: "remote", caption: { background: { colors: ["#FFFFFF", "#F1F5F9"] }, icon: { data: "checkmark.seal.fill", type: "sf_symbol" }, max_lines: 1, text: "Crush đã duyệt", text_color: "#2563EB", type: "static_content" } },
      { overlay_id: "caption:tick_lover", source: "remote", caption: { background: { colors: ["#0B1220", "#1E293B"] }, icon: { data: "checkmark.seal.fill", type: "sf_symbol" }, max_lines: 1, text: "Người yêu chính chủ", text_color: "#60A5FA", type: "static_content" } },
      { overlay_id: "caption:tick_bestie", source: "remote", caption: { background: { colors: ["#0F172A", "#1D4ED8"] }, icon: { data: "checkmark.seal.fill", type: "sf_symbol" }, max_lines: 1, text: "Bạn thân đã xác minh", text_color: "#93C5FD", type: "static_content" } }
    ]
  },
  {
    section: "🎄 Noel",
    items: [
      { overlay_id: "caption:noel_peace", source: "remote", caption: { background: { colors: ["#0F172A", "#1E3A8A"] }, icon: { data: "🎄", type: "emoji" }, max_lines: 1, text: "Giáng sinh an lành", text_color: "#FFFFFF", type: "static_content" } },
      { overlay_id: "caption:noel_night", source: "remote", caption: { background: { colors: ["#090D16", "#1E293B"] }, icon: { data: "🎅", type: "emoji" }, max_lines: 1, text: "Đêm Giáng sinh", text_color: "#FFFFFF", type: "static_content" } },
      { overlay_id: "caption:noel_warm", source: "remote", caption: { background: { colors: ["#451A03", "#78350F"] }, icon: { data: "✨", type: "emoji" }, max_lines: 1, text: "Ấm áp mùa Noel", text_color: "#FEF3C7", type: "static_content" } },
      { overlay_id: "caption:noel_candy", source: "remote", caption: { background: { colors: ["#DC2626", "#EF4444"] }, icon: { data: "🍭", type: "emoji" }, max_lines: 1, text: "Kẹo gậy ngọt ngào", text_color: "#FFFFFF", type: "static_content" } },
      { overlay_id: "caption:noel_festival", source: "remote", caption: { background: { colors: ["#064E3B", "#047857"] }, icon: { data: "🎁", type: "emoji" }, max_lines: 1, text: "Mùa lễ hội tới rồi", text_color: "#ECFDF5", type: "static_content" } },
      { overlay_id: "caption:noel_winter", source: "remote", caption: { background: { colors: ["#DBEAFE", "#EFF6FF"] }, icon: { data: "❄️", type: "emoji" }, max_lines: 1, text: "Mùa đông không lạnh vì có nhau", text_color: "#1E3A8A", type: "static_content" } },
      { overlay_id: "caption:noel_gift", source: "remote", caption: { background: { colors: ["#991B1B", "#DC2626"] }, icon: { data: "🎁", type: "emoji" }, max_lines: 1, text: "Mở quà thôi!", text_color: "#FFFFFF", type: "static_content" } }
    ]
  },
  {
    section: "🎨 Trend TikTok",
    items: [
      { overlay_id: "caption:hoi_chieu_troi_mua", source: "remote", caption: { background: { colors: ["#546E7A", "#263238"] }, icon: { data: "🌧️", type: "emoji" }, max_lines: 1, text: "Hồi chiều trời mưa...", text_color: "#FFFFFFE6", type: "static_content" } },
      { overlay_id: "caption:con_vien_la_lan", source: "remote", caption: { background: { colors: ["#12C2E9", "#F64F59"] }, icon: { data: "🍂", type: "emoji" }, max_lines: 1, text: "côn viên lá làn", text_color: "#FFFFFFE6", type: "static_content" } },
      { overlay_id: "caption:gian_dang_iu_hong", source: "remote", caption: { background: { colors: ["#3E2723", "#6D4C41", "#A1887F"] }, icon: { data: "🪳", type: "emoji" }, max_lines: 1, text: "Gián đáng iu hong", text_color: "#FFFFFFE6", type: "static_content" } },
      { overlay_id: "caption:nau_xoi", source: "remote", caption: { background: { colors: ["#7B1FA2", "#E91E63", "#FFB74D"] }, icon: { data: "🙀", type: "emoji" }, max_lines: 1, text: "Nấu xói", text_color: "#FFFFFFE6", type: "static_content" } },
      { overlay_id: "caption:co_tien_lam_phien_thien_ha", source: "remote", caption: { background: { colors: ["#0F0C29", "#302B63", "#F7971E", "#FFD200"] }, icon: { data: "💰", type: "emoji" }, max_lines: 1, text: "Có tiền làm phiền thiên hạ", text_color: "#FFFFFFE6", type: "static_content" } },
      { overlay_id: "caption:nguoi_im_lang_gap_nguoi_hay_noi", source: "remote", caption: { background: { colors: ["#232526", "#414345", "#6C7A89", "#B0BEC5"] }, icon: { data: "🤐", type: "emoji" }, max_lines: 1, text: "Người im lặng gặp người hay nói", text_color: "#FFFFFFE6", type: "static_content" } },
      { overlay_id: "caption:roi_let_luon", source: "remote", caption: { background: { colors: ["#FF9A9E", "#FECFEF", "#FBC2EB", "#A6C1EE"] }, icon: { data: "💅", type: "emoji" }, max_lines: 1, text: "rồi lét luôn", text_color: "#000000E6", type: "static_content" } },
      { overlay_id: "caption:roi_gay_luon", source: "remote", caption: { background: { colors: ["#FF6EC7", "#7873F5", "#4ADEDE", "#FFE66D"] }, icon: { data: "🌈", type: "emoji" }, max_lines: 1, text: "rồi gay luôn", text_color: "#FFFFFFE6", type: "static_content" } },
      { overlay_id: "caption:tuyet_doi_khong_nghe", source: "remote", caption: { background: { colors: ["#FF416C", "#FF4B2B"] }, icon: { data: "🙉", type: "emoji" }, max_lines: 1, text: "Tuyệt đối không nghe", text_color: "#FFFFFFE6", type: "static_content" } },
      { overlay_id: "caption:cha_nay_tu_luyen_ghe", source: "remote", caption: { background: { colors: ["#FFDEE9", "#B5FFFC", "#FAD0C4", "#FFD1FF"] }, icon: { data: "🪞", type: "emoji" }, max_lines: 1, text: "Cha này tự luyến ghê", text_color: "#000000E6", type: "static_content" } },
      { overlay_id: "caption:co_bien_co_bien", source: "remote", caption: { background: { colors: ["#FF512F", "#F09819", "#FFD200"] }, icon: { data: "🚨", type: "emoji" }, max_lines: 1, text: "Có biến có biến", text_color: "#FFFFFFE6", type: "static_content" } },
      { overlay_id: "caption:hong_drama", source: "remote", caption: { background: { colors: ["#8A2387", "#E94057", "#F27121"] }, icon: { data: "🍿", type: "emoji" }, max_lines: 1, text: "Hóng drama", text_color: "#FFFFFFE6", type: "static_content" } },
      { overlay_id: "caption:cuoi_vcl_m_oi", source: "remote", caption: { background: { colors: ["#F7971E", "#FFD200", "#FFEE58"] }, icon: { data: "😂", type: "emoji" }, max_lines: 1, text: "Cười vcl m oi", text_color: "#000000E6", type: "static_content" } },
      { overlay_id: "caption:vl_m_oi", source: "remote", caption: { background: { colors: ["#1F1C2C", "#928DAB", "#C9D6FF"] }, icon: { data: "😳", type: "emoji" }, max_lines: 1, text: "vl m ơi?", text_color: "#FFFFFFE6", type: "static_content" } },
      { overlay_id: "caption:noi_het_bi_mat_thi_co_yeu_hong", source: "remote", caption: { background: { colors: ["#EE9CA7", "#FFDDE1", "#C6FFDD", "#FBD786"] }, icon: { data: "🤫", type: "emoji" }, max_lines: 1, text: "Nói hết bị mật thì có yêu hong", text_color: "#000000E6", type: "static_content" } },
      { overlay_id: "caption:flex_den_hoi_tho_cuoi", source: "remote", caption: { background: { colors: ["#F7971E", "#FFD200"] }, icon: { data: "💎", type: "emoji" }, max_lines: 1, text: "Flex đến hơi thở cuối", text_color: "#000000E6", type: "static_content" } },
      { overlay_id: "caption:overthinking_vai_chuong", source: "remote", caption: { background: { colors: ["#2C3E50", "#4CA1AF"] }, icon: { data: "🤯", type: "emoji" }, max_lines: 1, text: "Overthinking vai chưởng", text_color: "#FFFFFFE6", type: "static_content" } },
      { overlay_id: "caption:chan_bo_may_di", source: "remote", caption: { background: { colors: ["#870000", "#190A05"] }, icon: { data: "🙄", type: "emoji" }, max_lines: 1, text: "Chan bố mày đi", text_color: "#FFFFFF", type: "static_content" } },
      { overlay_id: "caption:oach_xa_lach", source: "remote", caption: { background: { colors: ["#11998E", "#38EF7D"] }, icon: { data: "🥬", type: "emoji" }, max_lines: 1, text: "oách xà lách", text_color: "#FFFFFF", type: "static_content" } },
      { overlay_id: "caption:lai_phai_lo", source: "remote", caption: { background: { colors: ["#FBD3E9", "#BB377D", "#6A0572"] }, icon: { data: "💔", type: "emoji" }, max_lines: 1, text: "lại phải lọ", text_color: "#FFFFFFE6", type: "static_content" } },
      { overlay_id: "caption:ua_alo", source: "remote", caption: { background: { colors: ["#8E2DE2", "#4A00E0"] }, icon: { data: "📞", type: "emoji" }, max_lines: 1, text: "Ủa alo", text_color: "#FFFFFF", type: "static_content" } },
      { overlay_id: "caption:ke_chuyen_nghe_choi", source: "remote", caption: { background: { colors: ["#8A2387", "#E94057"] }, icon: { data: "🍿", type: "emoji" }, max_lines: 1, text: "Kể chuyện nghe chơi", text_color: "#FFFFFFE6", type: "static_content" } },
      { overlay_id: "caption:hom_nay_toi_buon", source: "remote", caption: { background: { colors: ["#141E30", "#243B55"] }, icon: { data: "🥀", type: "emoji" }, max_lines: 1, text: "hôm nay tôi buồn", text_color: "#FFFFFF", type: "static_content" } },
      { overlay_id: "caption:xinh_dep_tuyet_voi", source: "remote", caption: { background: { colors: ["#FC5C7D", "#6A82FB"] }, icon: { data: "💅", type: "emoji" }, max_lines: 1, text: "Xinh đẹp tuyệt vời", text_color: "#FFFFFFE6", type: "static_content" } },
      { overlay_id: "caption:tram_cam_nhe", source: "remote", caption: { background: { colors: ["#1F1C2C", "#928DAB"] }, icon: { data: "🫠", type: "emoji" }, max_lines: 1, text: "Trầm cảm nhẹ", text_color: "#FFFFFFE6", type: "static_content" } },
      { overlay_id: "caption:chua_du_wow", source: "remote", caption: { background: { colors: ["#FF5349", "#EB0C00"] }, icon: { data: "⭐", type: "emoji" }, max_lines: 1, text: "Chưa đủ wow", text_color: "#FFFFFFE6", type: "static_content" } },
      { overlay_id: "caption:boc_trung_sit_rit", source: "remote", caption: { background: { colors: ["#9C27B0", "#7B1FA2"] }, icon: { data: "🎁", type: "emoji" }, max_lines: 1, text: "Bóc trúng sít rịt", text_color: "#FFFFFFE6", type: "static_content" } },
      { overlay_id: "caption:hen_lam_moi_xui_duoc_vay_a", source: "remote", caption: { background: { colors: ["#00BCD4", "#0097A7"] }, icon: { data: "😅", type: "emoji" }, max_lines: 1, text: "Hèn lắm mới xui được vậy á", text_color: "#FFFFFFE6", type: "static_content" } },
      { overlay_id: "caption:ra_duong_ne_moi_anh", source: "remote", caption: { background: { colors: ["#2196F3", "#1976D2"] }, icon: { data: "👤", type: "emoji" }, max_lines: 1, text: "Ra đường nể mỗi anh", text_color: "#FFFFFFE6", type: "static_content" } },
      { overlay_id: "caption:cung_cung_di", source: "remote", caption: { background: { colors: ["#FFC107", "#FFA000"] }, icon: { data: "🚀", type: "emoji" }, max_lines: 1, text: "Cũng cứng đi", text_color: "#FFFFFFE6", type: "static_content" } },
      { overlay_id: "caption:tuyet_doi_dien_anh", source: "remote", caption: { background: { colors: ["#455A64", "#263238"] }, icon: { data: "📷", type: "emoji" }, max_lines: 1, text: "Tuyệt đối điện ảnh", text_color: "#FFFFFFE6", type: "static_content" } },
      { overlay_id: "caption:du_ba_khi_chua", source: "remote", caption: { background: { colors: ["#FF5722", "#E64A19"] }, icon: { data: "⚡", type: "emoji" }, max_lines: 1, text: "Đủ bá khí chưa", text_color: "#FFFFFFE6", type: "static_content" } },
      { overlay_id: "caption:ua_alo_2", source: "remote", caption: { background: { colors: ["#9C27B0", "#7B1FA2"] }, icon: { data: "❓", type: "emoji" }, max_lines: 1, text: "Ủa alo?", text_color: "#FFFFFFE6", type: "static_content" } },
      { overlay_id: "caption:cai_gi_vay_troi", source: "remote", caption: { background: { colors: ["#F44336", "#D32F2F"] }, icon: { data: "❗", type: "emoji" }, max_lines: 1, text: "Cái gì vậy trời", text_color: "#FFFFFFE6", type: "static_content" } },
      { overlay_id: "caption:nay_la_het_cuu", source: "remote", caption: { background: { colors: ["#607D8B", "#455A64"] }, icon: { data: "❌", type: "emoji" }, max_lines: 1, text: "Này là hết cứu", text_color: "#FFFFFFE6", type: "static_content" } },
      { overlay_id: "caption:qua_la_dien_anh", source: "remote", caption: { background: { colors: ["#26A69A", "#00897B"] }, icon: { data: "📷", type: "emoji" }, max_lines: 1, text: "Quá là điện ảnh", text_color: "#FFFFFFE6", type: "static_content" } }
    ]
  },
  {
    section: "📍 Check-in Vị Trí VIP",
    items: [
      { overlay_id: "caption:location_paris", source: "remote", caption: { background: { colors: ["#141E30", "#243B55"] }, icon: { data: "🗼", type: "emoji" }, max_lines: 1, text: "Tháp Eiffel, Paris 🇫🇷", text_color: "#FFFFFFE6", type: "static_content" } },
      { overlay_id: "caption:location_tokyo", source: "remote", caption: { background: { colors: ["#ED213A", "#93291E"] }, icon: { data: "⛩️", type: "emoji" }, max_lines: 1, text: "Shinjuku, Tokyo 🇯🇵", text_color: "#FFFFFFE6", type: "static_content" } },
      { overlay_id: "caption:location_monaco", source: "remote", caption: { background: { colors: ["#0F2027", "#203A43", "#2C5364"] }, icon: { data: "🛥️", type: "emoji" }, max_lines: 1, text: "Monaco Yacht Club ⚓", text_color: "#FFFFFFE6", type: "static_content" } },
      { overlay_id: "caption:location_dalat", source: "remote", caption: { background: { colors: ["#134E5E", "#71B280"] }, icon: { data: "🌲", type: "emoji" }, max_lines: 1, text: "Đà Lạt Sương Mù ☕", text_color: "#FFFFFFE6", type: "static_content" } },
      { overlay_id: "caption:location_manhattan", source: "remote", caption: { background: { colors: ["#232526", "#414345"] }, icon: { data: "🗽", type: "emoji" }, max_lines: 1, text: "Manhattan, New York 🇺🇸", text_color: "#FFFFFFE6", type: "static_content" } },
      { overlay_id: "caption:location_gangnam", source: "remote", caption: { background: { colors: ["#654ea3", "#eaafc8"] }, icon: { data: "✨", type: "emoji" }, max_lines: 1, text: "Gangnam, Seoul 🇰🇷", text_color: "#FFFFFFE6", type: "static_content" } }
    ]
  },
  {
    section: "⛅ Thời Tiết & Nhiệt Độ VIP",
    items: [
      { overlay_id: "caption:weather_snow", source: "remote", caption: { background: { colors: ["#70e1f5", "#ffd194"] }, icon: { data: "❄️", type: "emoji" }, max_lines: 1, text: "Tuyết rơi -2°C 🌨️", text_color: "#000000E6", type: "static_content" } },
      { overlay_id: "caption:weather_rain", source: "remote", caption: { background: { colors: ["#3a7bd5", "#3a6073"] }, icon: { data: "🌧️", type: "emoji" }, max_lines: 1, text: "Mưa rào lãng mạn 20°C ☔", text_color: "#FFFFFFE6", type: "static_content" } },
      { overlay_id: "caption:weather_autumn", source: "remote", caption: { background: { colors: ["#F3904F", "#3B4371"] }, icon: { data: "🍂", type: "emoji" }, max_lines: 1, text: "Nắng nhẹ chiều thu 24°C 🌤️", text_color: "#FFFFFFE6", type: "static_content" } },
      { overlay_id: "caption:weather_stars", source: "remote", caption: { background: { colors: ["#0F2027", "#2C5364"] }, icon: { data: "🌌", type: "emoji" }, max_lines: 1, text: "Trời đầy sao 18°C ✨", text_color: "#FFFFFFE6", type: "static_content" } },
      { overlay_id: "caption:weather_mist", source: "remote", caption: { background: { colors: ["#606c88", "#3f4c6b"] }, icon: { data: "🌫️", type: "emoji" }, max_lines: 1, text: "Sương mù giăng lối 15°C 💨", text_color: "#FFFFFFE6", type: "static_content" } }
    ]
  },
  {
    section: "🎨 Gen Z Life 🩻",
    items: [
      { overlay_id: "caption:hao_han", source: "remote", caption: { background: { colors: ["#114357", "#F29492"] }, icon: { data: "🗡️", type: "emoji" }, max_lines: 1, text: "Hảo hán", text_color: "#FFFFFF", type: "static_content" } },
      { overlay_id: "caption:cam_lanh", source: "remote", caption: { background: { colors: ["#2193B0", "#6DD5ED"] }, icon: { data: "🤧", type: "emoji" }, max_lines: 1, text: "Cảm lạnh", text_color: "#FFFFFF", type: "static_content" } },
      { overlay_id: "caption:bat_luc", source: "remote", caption: { background: { colors: ["#2C3E50", "#3498DB"] }, icon: { data: "🏳️", type: "emoji" }, max_lines: 1, text: "Bất lực", text_color: "#FFFFFF", type: "static_content" } },
      { overlay_id: "caption:xin_lui_duoc_chua", source: "remote", caption: { background: { colors: ["#F6D365", "#FDA085"] }, icon: { data: "🥺", type: "emoji" }, max_lines: 1, text: "Xin lũi được chưa", text_color: "#000000", type: "static_content" } },
      { overlay_id: "caption:rot_nuoc_mat", source: "remote", caption: { background: { colors: ["#1CB5E0", "#000046"] }, icon: { data: "😭", type: "emoji" }, max_lines: 1, text: "Rớt nước mắt", text_color: "#FFFFFF", type: "static_content" } },
      { overlay_id: "caption:guc_nga", source: "remote", caption: { background: { colors: ["#3A1C71", "#D76D77"] }, icon: { data: "📉", type: "emoji" }, max_lines: 1, text: "Gục ngã", text_color: "#FFFFFF", type: "static_content" } },
      { overlay_id: "caption:tien_dinh", source: "remote", caption: { background: { colors: ["#C33764", "#1D2671"] }, icon: { data: "🌪️", type: "emoji" }, max_lines: 1, text: "Tiền đình", text_color: "#FFFFFF", type: "static_content" } },
      { overlay_id: "caption:che_manh", source: "remote", caption: { background: { colors: ["#FF4E50", "#F9D423"] }, icon: { data: "👎", type: "emoji" }, max_lines: 1, text: "Chê mạnh", text_color: "#FFFFFF", type: "static_content" } },
      { overlay_id: "caption:xinh_gai_an_phim_1", source: "remote", caption: { background: { colors: ["#F77062", "#FE5196"] }, icon: { data: "💅", type: "emoji" }, max_lines: 1, text: "Xinh gái ấn phím 1", text_color: "#FFFFFF", type: "static_content" } },
      { overlay_id: "caption:di_lam_vi_dam_me", source: "remote", caption: { background: { colors: ["#FDC830", "#F37335"] }, icon: { data: "🤡", type: "emoji" }, max_lines: 1, text: "Đi làm vì đam mê", text_color: "#FFFFFF", type: "static_content" } }
    ]
  },
  {
    section: "🎨 Gen Z Slay",
    items: [
      { overlay_id: "caption:tinh_hoa_hoi_tu", source: "remote", caption: { background: { colors: ["#FFD700", "#FF8C00"] }, icon: { data: "✨", type: "emoji" }, max_lines: 1, text: "Tinh hoa hội tụ", text_color: "#000000E6", type: "static_content" } },
      { overlay_id: "caption:phu_tinh_khong_phu_ban", source: "remote", caption: { background: { colors: ["#8E2DE2", "#4A00E0"] }, icon: { data: "🕶️", type: "emoji" }, max_lines: 1, text: "Phụ tình không phụ bản", text_color: "#FFFFFFE6", type: "static_content" } },
      { overlay_id: "caption:ngoan_xinh_yeu", source: "remote", caption: { background: { colors: ["#FFAFBD", "#FFC3A0"] }, icon: { data: "🌸", type: "emoji" }, max_lines: 1, text: "Ngoan xinh yêu của ai?", text_color: "#000000E6", type: "static_content" } },
      { overlay_id: "caption:nhin_la_biet_uy_tin", source: "remote", caption: { background: { colors: ["#2980B9", "#2C3E50"] }, icon: { data: "👌", type: "emoji" }, max_lines: 1, text: "Nhìn là biết uy tín", text_color: "#FFFFFFE6", type: "static_content" } }
    ]
  },
  {
    section: "🎨 Meme vui nhộn",
    items: [
      { overlay_id: "caption:cuoi_xiu", source: "remote", caption: { background: { colors: ["#FFEB3B", "#FF9800"] }, icon: { data: "😎", type: "emoji" }, max_lines: 1, text: "Cười xỉu", text_color: "#000000E6", type: "static_content" } },
      { overlay_id: "caption:toang_that_roi", source: "remote", caption: { background: { colors: ["#F44336", "#B71C1C"] }, icon: { data: "🐉", type: "emoji" }, max_lines: 1, text: "Toang thật rồi", text_color: "#FFFFFFE6", type: "static_content" } },
      { overlay_id: "caption:toi_roi_toi_roi", source: "remote", caption: { background: { colors: ["#673AB7", "#512DA8"] }, icon: { data: "❗", type: "emoji" }, max_lines: 1, text: "Tới rồi tới rồi", text_color: "#FFFFFFE6", type: "static_content" } },
      { overlay_id: "caption:khong_the_tin_noi", source: "remote", caption: { background: { colors: ["#00BCD4", "#0097A7"] }, icon: { data: "❓", type: "emoji" }, max_lines: 1, text: "Không thể tin nổi", text_color: "#FFFFFFE6", type: "static_content" } }
    ]
  },
  {
    section: "🎨 Bất ổn & Khó đỡ",
    items: [
      { overlay_id: "caption:luon_vui_tuoi", source: "remote", caption: { background: { colors: ["#00F2FE", "#4FACFE"] }, icon: { data: "🤡", type: "emoji" }, max_lines: 1, text: "Luôn vui tươi", text_color: "#FFFFFFE6", type: "static_content" } },
      { overlay_id: "caption:bat_on_that_su", source: "remote", caption: { background: { colors: ["#636363", "#A2AB58"] }, icon: { data: "🫠", type: "emoji" }, max_lines: 1, text: "Bất ổn thật sự", text_color: "#FFFFFFE6", type: "static_content" } },
      { overlay_id: "caption:khong_cam_xuc", source: "remote", caption: { background: { colors: ["#434343", "#000000"] }, icon: { data: "🗿", type: "emoji" }, max_lines: 1, text: "Không cảm xúc", text_color: "#FFFFFFE6", type: "static_content" } },
      { overlay_id: "caption:phu_huynh_dung_xem", source: "remote", caption: { background: { colors: ["#FF0844", "#FFB199"] }, icon: { data: "🙈", type: "emoji" }, max_lines: 1, text: "Phụ huynh đừng xem", text_color: "#FFFFFFE6", type: "static_content" } }
    ]
  },
  {
    section: "🎨 Check VAR & Hóng hớt",
    items: [
      { overlay_id: "caption:check_var", source: "remote", caption: { background: { colors: ["#11998E", "#38EF7D"] }, icon: { data: "📺", type: "emoji" }, max_lines: 1, text: "Check VAR liền", text_color: "#FFFFFFE6", type: "static_content" } },
      { overlay_id: "caption:qua_nhieu_su_de_thuong", source: "remote", caption: { background: { colors: ["#F38181", "#FCE38A"] }, icon: { data: "🎀", type: "emoji" }, max_lines: 1, text: "Quá nhiều sự dễ thương", text_color: "#000000E6", type: "static_content" } },
      { overlay_id: "caption:mac_bay_tinh_yeu", source: "remote", caption: { background: { colors: ["#EE9CA7", "#FFDDE1"] }, icon: { data: "💘", type: "emoji" }, max_lines: 1, text: "Mắc bẫy tình yêu", text_color: "#000000E6", type: "static_content" } },
      { overlay_id: "caption:song_gio_phu_doi_trai", source: "remote", caption: { background: { colors: ["#3A1C71", "#D76D77"] }, icon: { data: "🌪️", type: "emoji" }, max_lines: 1, text: "Sóng gió phủ đời trai", text_color: "#FFFFFFE6", type: "static_content" } }
    ]
  },
  {
    section: "🎨 Độc lạ",
    items: [
      { overlay_id: "caption:xin_vinh_biet_cu", source: "remote", caption: { background: { colors: ["#232526", "#414345"] }, icon: { data: "🕯️", type: "emoji" }, max_lines: 1, text: "Xin vĩnh biệt cụ", text_color: "#FFFFFFE6", type: "static_content" } },
      { overlay_id: "caption:chay_ngay_di", source: "remote", caption: { background: { colors: ["#D31027", "#EA384D"] }, icon: { data: "🏃💨", type: "emoji" }, max_lines: 1, text: "Chạy ngay đi", text_color: "#FFFFFFE6", type: "static_content" } },
      { overlay_id: "caption:luc_nao_co_tien_thi_moi_di_a", source: "remote", caption: { background: { colors: ["#0F2027", "#203A43", "#2C5364"] }, icon: { data: "💸", type: "emoji" }, max_lines: 1, text: "Lúc nào có tiền thì mới đi á", text_color: "#FFFFFFE6", type: "static_content" } },
      { overlay_id: "caption:cu_tu_tu_khoai_se_nhu", source: "remote", caption: { background: { colors: ["#56AB2F", "#A8E063"] }, icon: { data: "🥔", type: "emoji" }, max_lines: 1, text: "Cứ từ từ khoai sẽ nhừ", text_color: "#000000E6", type: "static_content" } },
      { overlay_id: "caption:kiem_tra_nhan_pham", source: "remote", caption: { background: { colors: ["#654EA3", "#EAAFC8"] }, icon: { data: "🎲", type: "emoji" }, max_lines: 1, text: "Kiểm tra nhân phẩm", text_color: "#FFFFFFE6", type: "static_content" } },
      { overlay_id: "caption:doc_so_tai_khoan", source: "remote", caption: { background: { colors: ["#1E90FF", "#00D4FF"] }, icon: { data: "💳", type: "emoji" }, max_lines: 1, text: "đọc số tài khoản", text_color: "#FFFFFFE6", type: "static_content" } },
      { overlay_id: "caption:ai_so_thi_di_ve", source: "remote", caption: { background: { colors: ["#B71C1C", "#FF5722"] }, icon: { data: "🏃", type: "emoji" }, max_lines: 1, text: "ai sợ thì đi về", text_color: "#FFFFFFE6", type: "static_content" } },
      { overlay_id: "caption:con_cai_nit", source: "remote", caption: { background: { colors: ["#D7CCC8", "#8D6E63"] }, icon: { data: "🧶", type: "emoji" }, max_lines: 1, text: "còn cái nịt", text_color: "#FFFFFFE6", type: "static_content" } },
      { overlay_id: "caption:canh_bao_co_hat", source: "remote", caption: { background: { colors: ["#9C27B0", "#E91E63"] }, icon: { data: "🎤", type: "emoji" }, max_lines: 1, text: "cảnh báo có hát", text_color: "#FFFFFFE6", type: "static_content" } },
      { overlay_id: "caption:than_chua_ma_don", source: "remote", caption: { background: { colors: ["#607D8B", "#37474F"] }, icon: { data: "😔", type: "emoji" }, max_lines: 1, text: "Thân chưa mà dỡn", text_color: "#FFFFFFE6", type: "static_content" } },
      { overlay_id: "caption:ai_muon", source: "remote", caption: { background: { colors: ["#E91E63", "#F44336"] }, icon: { data: "🤔", type: "emoji" }, max_lines: 1, text: "Ai mượn?", text_color: "#FFFFFFE6", type: "static_content" } },
      { overlay_id: "caption:hay_ra_de_qua_a", source: "remote", caption: { background: { colors: ["#FFF59D", "#80DEEA"] }, icon: { data: "🥺", type: "emoji" }, max_lines: 1, text: "Hay ra dẻ quá à!", text_color: "#000000E6", type: "static_content" } },
      { overlay_id: "caption:giam_suc_manh_con_tuong", source: "remote", caption: { background: { colors: ["#4CAF50", "#00BCD4"] }, icon: { data: "🎮", type: "emoji" }, max_lines: 1, text: "Giảm sức mạnh con tướng", text_color: "#FFFFFFE6", type: "static_content" } },
      { overlay_id: "caption:mac_co_qua_hai_oi", source: "remote", caption: { background: { colors: ["#FFB74D", "#F8BBD0"] }, icon: { data: "😭", type: "emoji" }, max_lines: 1, text: "Mắc cỡ quá hai ơi", text_color: "#FFFFFFE6", type: "static_content" } },
      { overlay_id: "caption:minh_la_lop", source: "remote", caption: { background: { colors: ["#263238", "#455A64"] }, icon: { data: "🛞", type: "emoji" }, max_lines: 1, text: "Mình là lốp", text_color: "#FFFFFFE6", type: "static_content" } },
      { overlay_id: "caption:dep_trai_co_gi_sai", source: "remote", caption: { background: { colors: ["#FF5722", "#FFC107"] }, icon: { data: "😎", type: "emoji" }, max_lines: 1, text: "Đẹp trai có gì sai", text_color: "#000000E6", type: "static_content" } },
      { overlay_id: "caption:mong_ton_hoa_sen", source: "remote", caption: { background: { colors: ["#D8B4E2", "#F8BBD0"] }, icon: { data: "🪷", type: "emoji" }, max_lines: 1, text: "Mong tôn hoa sen thấy cảnh này", text_color: "#FFFFFFE6", type: "static_content" } },
      { overlay_id: "caption:dam_nhau_khong", source: "remote", caption: { background: { colors: ["#E53935", "#FF7043"] }, icon: { data: "🥊", type: "emoji" }, max_lines: 1, text: "đấm nhau không", text_color: "#FFFFFFE6", type: "static_content" } },
      { overlay_id: "caption:sieu_cap_ba_khi", source: "remote", caption: { background: { colors: ["#EC407A", "#F44336"] }, icon: { data: "🐉", type: "emoji" }, max_lines: 1, text: "siêu cấp bá khí", text_color: "#FFFFFFE6", type: "static_content" } },
      { overlay_id: "caption:du_an_ma", source: "remote", caption: { background: { colors: ["#263238", "#455A64"] }, icon: { data: "👻", type: "emoji" }, max_lines: 1, text: "dự án ma", text_color: "#FFFFFFE6", type: "static_content" } },
      { overlay_id: "caption:doi_roi", source: "remote", caption: { background: { colors: ["#FF5F6D", "#FFC371"] }, icon: { data: "😤", type: "emoji" }, max_lines: 1, text: "Dỗi rồi", text_color: "#FFFFFF", type: "static_content" } },
      { overlay_id: "caption:dang_ban_tuong_tu", source: "remote", caption: { background: { colors: ["#1A2980", "#26D0CE"] }, icon: { data: "💭", type: "emoji" }, max_lines: 1, text: "Đang bận tương tư", text_color: "#FFFFFF", type: "static_content" } },
      { overlay_id: "caption:mo_hon_nhung_tam_hien", source: "remote", caption: { background: { colors: ["#FFB75E", "#ED8F03"] }, icon: { data: "🐤", type: "emoji" }, max_lines: 1, text: "Mỏ hỗn nhưng tâm hiền", text_color: "#FFFFFF", type: "static_content" } },
      { overlay_id: "caption:muon_duoc_om", source: "remote", caption: { background: { colors: ["#FF9A9E", "#FECFEF"] }, icon: { data: "🫂", type: "emoji" }, max_lines: 1, text: "Muốn được ôm", text_color: "#FFFFFF", type: "static_content" } }
    ]
  },
  {
    section: "🎨 Đời sống",
    items: [
      { overlay_id: "caption:ngay_moi_vui_ve", source: "remote", caption: { background: { colors: ["#4CAF50", "#2E7D32"] }, icon: { data: "☀️", type: "emoji" }, max_lines: 1, text: "Ngày mới vui vẻ", text_color: "#FFFFFFE6", type: "static_content" } },
      { overlay_id: "caption:ngu_ngon", source: "remote", caption: { background: { colors: ["#3F51B5", "#1A237E"] }, icon: { data: "🌙", type: "emoji" }, max_lines: 1, text: "Ngủ ngon", text_color: "#FFFFFFE6", type: "static_content" } },
      { overlay_id: "caption:an_com_chua", source: "remote", caption: { background: { colors: ["#FF9800", "#F57C00"] }, icon: { data: "🍽️", type: "emoji" }, max_lines: 1, text: "Ăn cơm chưa?", text_color: "#FFFFFFE6", type: "static_content" } },
      { overlay_id: "caption:di_choi_khong", source: "remote", caption: { background: { colors: ["#E91E63", "#C2185B"] }, icon: { data: "✈️", type: "emoji" }, max_lines: 1, text: "Đi chơi không?", text_color: "#FFFFFFE6", type: "static_content" } }
    ]
  },
  {
    section: "🎨 Góc Deadline & Đi Làm",
    items: [
      { overlay_id: "caption:deadline_ruot", source: "remote", caption: { background: { colors: ["#ED213A", "#93291E"] }, icon: { data: "🔥", type: "emoji" }, max_lines: 1, text: "Deadline dí tụt quần", text_color: "#FFFFFFE6", type: "static_content" } },
      { overlay_id: "caption:ca_o_ran_doc", source: "remote", caption: { background: { colors: ["#0F2027", "#1B5E20", "#66BB6A"] }, icon: { data: "🐍", type: "emoji" }, max_lines: 1, text: "Cả ổ rắn độc", text_color: "#FFFFFFE6", type: "static_content" } },
      { overlay_id: "caption:tien_dau_ma_tieu", source: "remote", caption: { background: { colors: ["#11998E", "#38EF7D"] }, icon: { data: "💸", type: "emoji" }, max_lines: 1, text: "Tiền đâu mà tiêu", text_color: "#FFFFFFE6", type: "static_content" } },
      { overlay_id: "caption:nghien_cuu_khoa_hoc", source: "remote", caption: { background: { colors: ["#0F2027", "#2C5364"] }, icon: { data: "☕", type: "emoji" }, max_lines: 1, text: "Cần nạp cafein gấp", text_color: "#FFFFFFE6", type: "static_content" } }
    ]
  },
  {
    section: "☕ Daily Vibe & Chữa Lành",
    items: [
      { overlay_id: "caption:matcha_latte", source: "remote", caption: { background: { colors: ["#11998E", "#38EF7D"] }, icon: { data: "🍵", type: "emoji" }, max_lines: 1, text: "Matcha Latte 🍵", text_color: "#FFFFFFE6", type: "static_content" } },
      { overlay_id: "caption:rainy_day", source: "remote", caption: { background: { colors: ["#3A6073", "#3A7BD5"] }, icon: { data: "🌧️", type: "emoji" }, max_lines: 1, text: "Rainy Day ☕🌧️", text_color: "#FFFFFFE6", type: "static_content" } },
      { overlay_id: "caption:night_vibes", source: "remote", caption: { background: { colors: ["#0F2027", "#2C5364"] }, icon: { data: "🌌", type: "emoji" }, max_lines: 1, text: "Night Vibes 🌌", text_color: "#FFFFFFE6", type: "static_content" } },
      { overlay_id: "caption:2am_thoughts", source: "remote", caption: { background: { colors: ["#141E30", "#243B55"] }, icon: { data: "🌙", type: "emoji" }, max_lines: 1, text: "2:00 AM Thoughts 🌙", text_color: "#FFFFFFE6", type: "static_content" } },
      { overlay_id: "caption:pin_1", source: "remote", caption: { background: { colors: ["#ED213A", "#93291E"] }, icon: { data: "🪫", type: "emoji" }, max_lines: 1, text: "Cảnh báo: Pin còn 1% 🪫", text_color: "#FFFFFFE6", type: "static_content" } },
      { overlay_id: "caption:offline_heal", source: "remote", caption: { background: { colors: ["#0052D4", "#4364F7"] }, icon: { data: "🔋", type: "emoji" }, max_lines: 1, text: "Offline để hồi sinh 🔋", text_color: "#FFFFFFE6", type: "static_content" } },
      { overlay_id: "caption:nam_im", source: "remote", caption: { background: { colors: ["#434343", "#000000"] }, icon: { data: "🛌", type: "emoji" }, max_lines: 1, text: "Nhiệm vụ hôm nay: Nằm im 🛌", text_color: "#FFFFFFE6", type: "static_content" } }
    ]
  },
  {
    section: "💕 Tình Bạn & Tình Yêu Son Sắt",
    items: [
      { overlay_id: "caption:bet_phen", source: "remote", caption: { background: { colors: ["#F12711", "#F5AF19"] }, icon: { data: "👯‍♀️", type: "emoji" }, max_lines: 1, text: "Bét Phen Pho Ri Vờ 👯‍♀️", text_color: "#FFFFFFE6", type: "static_content" } },
      { overlay_id: "caption:cuc_vang", source: "remote", caption: { background: { colors: ["#F7971E", "#FFD200"] }, icon: { data: "💛", type: "emoji" }, max_lines: 1, text: "Bạn là cục vàng cụa tui ✨", text_color: "#FFFFFFE6", type: "static_content" } },
      { overlay_id: "caption:tren_tinh_ban", source: "remote", caption: { background: { colors: ["#E55D87", "#5FC3E4"] }, icon: { data: "💖", type: "emoji" }, max_lines: 1, text: "Trên tình bạn dưới tình yêu 💖", text_color: "#FFFFFFE6", type: "static_content" } },
      { overlay_id: "caption:len_do", source: "remote", caption: { background: { colors: ["#FC466B", "#3F5EFB"] }, icon: { data: "🛵", type: "emoji" }, max_lines: 1, text: "Lên đồ đi chơi thôiiiii 🛵", text_color: "#FFFFFFE6", type: "static_content" } },
      { overlay_id: "caption:tang_hoa", source: "remote", caption: { background: { colors: ["#EE9CA7", "#FFDDE1"] }, icon: { data: "💐", type: "emoji" }, max_lines: 1, text: "POV: Bạn được tặng hoa 💐", text_color: "#FFFFFFE6", type: "static_content" } }
    ]
  },
  {
    section: "🏝️ Check-in Du Lịch Việt Nam",
    items: [
      { overlay_id: "caption:checkin_phuquy", source: "remote", caption: { background: { colors: ["#2193B0", "#6DD5ED"] }, icon: { data: "🌊", type: "emoji" }, max_lines: 1, text: "Đảo Phú Quý 🏝️", text_color: "#FFFFFFE6", type: "static_content" } },
      { overlay_id: "caption:checkin_dalat", source: "remote", caption: { background: { colors: ["#134E5E", "#71B280"] }, icon: { data: "🌲", type: "emoji" }, max_lines: 1, text: "Đà Lạt Mộng Mơ 🌲", text_color: "#FFFFFFE6", type: "static_content" } },
      { overlay_id: "caption:checkin_sapa", source: "remote", caption: { background: { colors: ["#556270", "#4ECDC4"] }, icon: { data: "🏔️", type: "emoji" }, max_lines: 1, text: "Sa Pa Trong Sương 🏔️", text_color: "#FFFFFFE6", type: "static_content" } },
      { overlay_id: "caption:checkin_hanoi", source: "remote", caption: { background: { colors: ["#C33764", "#1D2671"] }, icon: { data: "🏮", type: "emoji" }, max_lines: 1, text: "Hà Nội 36 Phố Phường 🏮", text_color: "#FFFFFFE6", type: "static_content" } },
      { overlay_id: "caption:checkin_saigon", source: "remote", caption: { background: { colors: ["#FF416C", "#FF4B2B"] }, icon: { data: "🏙️", type: "emoji" }, max_lines: 1, text: "Sài Gòn Hoa Lệ 🏙️", text_color: "#FFFFFFE6", type: "static_content" } },
      { overlay_id: "caption:checkin_hoian", source: "remote", caption: { background: { colors: ["#FFB75E", "#ED8F03"] }, icon: { data: "✨", type: "emoji" }, max_lines: 1, text: "Phố Cổ Hội An 🏮", text_color: "#FFFFFFE6", type: "static_content" } }
    ]
  },
  {
    section: "🎨 Chứng Nhận Locket VIP",
    items: [
      { overlay_id: "caption:locket_cuti", source: "remote", caption: { background: { colors: ["#FF9A9E", "#FECFEF"] }, icon: { data: "🌸", type: "emoji" }, max_lines: 1, text: "Locket xác nhận bạn cutii", text_color: "#FFFFFFE6", type: "static_content" } },
      { overlay_id: "caption:locket_xinh", source: "remote", caption: { background: { colors: ["#FA709A", "#FEE140"] }, icon: { data: "💅", type: "emoji" }, max_lines: 1, text: "Locket xác nhận bạn xinh gái", text_color: "#FFFFFFE6", type: "static_content" } },
      { overlay_id: "caption:locket_dep", source: "remote", caption: { background: { colors: ["#4FACFE", "#00F2FE"] }, icon: { data: "👑", type: "emoji" }, max_lines: 1, text: "Locket xác nhận bạn đẹp trai", text_color: "#FFFFFFE6", type: "static_content" } },
      { overlay_id: "caption:locket_dangiu", source: "remote", caption: { background: { colors: ["#F093FB", "#F5576C"] }, icon: { data: "🫶", type: "emoji" }, max_lines: 1, text: "Locket xác nhận bạn đáng yêu", text_color: "#FFFFFFE6", type: "static_content" } },
      { overlay_id: "caption:gai_dep", source: "remote", caption: { background: { colors: ["#FF758C", "#FF7EB3"] }, icon: { data: "💋", type: "emoji" }, max_lines: 1, text: "Đã xác minh: Gái đẹp 100%", text_color: "#FFFFFFE6", type: "static_content" } },
      { overlay_id: "caption:trai_dep", source: "remote", caption: { background: { colors: ["#13547A", "#80D0C7"] }, icon: { data: "🕶️", type: "emoji" }, max_lines: 1, text: "Đã xác minh: Trai đẹp 100%", text_color: "#FFFFFFE6", type: "static_content" } },
      { overlay_id: "caption:be_ngoan", source: "remote", caption: { background: { colors: ["#FFE000", "#799F0C"] }, icon: { data: "🧸", type: "emoji" }, max_lines: 1, text: "Đã xác nhận: Bé ngoan xuất sắc", text_color: "#FFFFFFE6", type: "static_content" } },
      { overlay_id: "caption:tuyen_duong", source: "remote", caption: { background: { colors: ["#F857A6", "#FF5858"] }, icon: { data: "🌟", type: "emoji" }, max_lines: 1, text: "Locket tuyên dương bạn cute", text_color: "#FFFFFFE6", type: "static_content" } }
    ]
  },
  {
    section: "🎨 Holiday Caption",
    items: [
      { overlay_id: "caption:tet_lixi_2027", source: "remote", caption: { background: { colors: ["#16657A", "#C62828"] }, icon: { data: "🧧🧧", type: "emoji" }, max_lines: 1, text: "Tết lì xì tôi: 500k hay nhiều hơn?", text_color: "#FFFFFFE6", type: "static_content" } },
      { overlay_id: "caption:halloween_2026", source: "remote", caption: { background: { colors: ["#150804", "#C8540D"] }, icon: { data: "🎃", type: "emoji" }, max_lines: 1, text: "Halloween", localized_text: { en: "Halloween", vn: "Halloween" }, text_color: "#FFB182", type: "static_content" } },
      { overlay_id: "caption:autumn_2026", source: "remote", caption: { background: { colors: ["#FFE0A0", "#F6A53A"] }, icon: { data: "🍂", type: "emoji" }, max_lines: 1, text: "Xin chào Mùa Thu", localized_text: { en: "Xin chào Mùa Thu", vn: "Xin chào Mùa Thu" }, text_color: "#FFFFFF", type: "static_content" } },
      { overlay_id: "caption:christmas_eve_2026", source: "remote", caption: { background: { colors: ["#2FA85F", "#176B3A"] }, icon: { data: "🕯️", type: "emoji" }, max_lines: 1, text: "Giáng sinh an lành", localized_text: { en: "Giáng sinh an lành", vn: "Giáng sinh an lành" }, text_color: "#FFFFFF", type: "static_content" } },
      { overlay_id: "caption:christmas_day_2026", source: "remote", caption: { background: { colors: ["#E53935", "#A81818"] }, icon: { data: "🎄", type: "emoji" }, max_lines: 1, text: "Giáng sinh an lành", localized_text: { en: "Giáng sinh an lành", vn: "Giáng sinh an lành" }, text_color: "#FFFFFF", type: "static_content" } },
      { overlay_id: "caption:new_years_eve_2026", source: "remote", caption: { background: { colors: ["#FFC64B", "#FFEDBF"] }, icon: { data: "🥂", type: "emoji" }, max_lines: 1, text: "Xin chào 2027!", localized_text: { en: "Xin chào 2027!", vn: "Xin chào 2027!" }, text_color: "#643F00", type: "static_content" } },
      { overlay_id: "caption:new_years_day_2027", source: "remote", caption: { background: { colors: ["#3B00EC", "#823FFF"] }, icon: { data: "💫", type: "emoji" }, max_lines: 1, text: "Xin chào 2027!", localized_text: { en: "Xin chào 2027!", vn: "Xin chào 2027!" }, text_color: "#FFFFFF", type: "static_content" } },
      { overlay_id: "caption:new_years_day_2027_alternate", source: "remote", caption: { background: { colors: ["#FF0062", "#FF783F"] }, max_lines: 1, text: "2027", text_color: "#FFFFFF", type: "static_content" } }
    ]
  },
  {
    section: "🎨 Decorative by Locket",
    items: [
      { overlay_id: "caption:party_time", source: "remote", caption: { background: { colors: ["#5EFFF5", "#FCFF57"] }, icon: { data: "🪩", type: "emoji" }, max_lines: 1, text: "Party Time!", text_color: "#000000E6", type: "static_content" } },
      { overlay_id: "caption:good_morning", source: "remote", daily_start_hour: 5, daily_end_hour: 10, caption: { background: { colors: ["#EF7402", "#EABF0F"] }, icon: { data: "☀️", type: "emoji" }, max_lines: 1, text: "Good morning", text_color: "#FFFFFFE5", type: "static_content" } },
      { overlay_id: "caption:goodnight", source: "remote", daily_start_hour: 19.5, daily_end_hour: 24, caption: { background: { colors: ["#370C6F", "#575CD4"] }, icon: { data: "🌙", type: "emoji" }, max_lines: 1, text: "Goodnight", text_color: "#FFFFFFE6", type: "static_content" } },
      { overlay_id: "caption:ootd", source: "remote", caption: { background: { colors: ["#FFFFFF", "#DBDBDB"] }, icon: { data: "🕶", type: "emoji" }, max_lines: 1, text: "OOTD", text_color: "#101010E6", type: "static_content" } },
      { overlay_id: "caption:miss_you", source: "remote", caption: { background: { colors: ["#EC0C00", "#FF493F"] }, icon: { data: "🥰", type: "emoji" }, max_lines: 1, text: "Miss you", text_color: "#FFFFFFDB", type: "static_content" } }
    ]
  }
];

(function () {
  var reqUrl = (typeof $request !== "undefined" && $request && $request.url) ? $request.url : "";
  var remoteConfigMatch = /^https:\/\/firebaseremoteconfig\.googleapis\.com\/v1\/projects\/([^/?#]+)\/namespaces\/[^/?#]+:fetch(?:[?#]|$)/.exec(reqUrl);
  if (!remoteConfigMatch || (remoteConfigMatch[1] !== "locket-4252a" && remoteConfigMatch[1] !== "641029076083")) {
    $done({});
    return;
  }

  // HTTP-REQUEST: Xóa header cache để tránh Firebase trả về 304
  if (typeof $response === "undefined" || $response === null) {
    var reqHeaders = ($request && $request.headers) ? Object.assign({}, $request.headers) : {};
    delete reqHeaders["If-None-Match"];
    delete reqHeaders["if-none-match"];
    delete reqHeaders["If-Modified-Since"];
    delete reqHeaders["if-modified-since"];
    delete reqHeaders["x-goog-if-none-match"];
    delete reqHeaders["X-Goog-If-None-Match"];
    var reqResult = { headers: reqHeaders };
    if ($request && $request.body) reqResult.body = $request.body;
    $done(reqResult);
    return;
  }

  // HTTP-RESPONSE: Bơm Gold, Video 60s, AI Filter, Photobooth & Full Captions
  var rawBody = ($response && $response.body) || "";
  var obj = parseJsonSafe(rawBody);
  if (Number($response.status || $response.statusCode || 0) !== 200 || !obj || !obj.entries || typeof obj.entries !== "object") {
    $done({});
    return;
  }

  obj.state = "UPDATE";
  var origTplVer = Number(obj.templateVersion || 0) || 0;
  obj.templateVersion = String(Math.max(origTplVer + 1, 9009200000001));

  var gatesPatch = {
    streak_recovery: "enabled", streakRecovery: "enabled",
    app_icon_picker: "enabled", appIconPicker: "enabled",
    camera_roll: "enabled", cameraRoll: "enabled",
    camera_theme: "enabled", cameraTheme: "enabled",
    gold_camera_themes: "enabled",
    camera_styles: "enabled", cameraStyles: "enabled", camera_styles_enabled: "enabled",
    camera_viewfinder_controls: "enabled", cameraViewfinderControls: "enabled",
    camera_filter_sheet: "enabled", cameraFilterSheet: "enabled",
    camera_filters: "enabled", cameraFilters: "enabled",
    custom_filters: "enabled", customFilters: "enabled",
    allows_custom_filters: "enabled", allowsCustomFilters: "enabled",
    custom_filter_generation: "enabled", customFilterGeneration: "enabled",
    ai_looks: "enabled", aiLooks: "enabled",
    ai_filters: "enabled", aiFilters: "enabled",
    ai_generation: "enabled", aiGeneration: "enabled",
    create_look: "enabled", createLook: "enabled",
    create_looks: "enabled", createLooks: "enabled",
    generative_filters: "enabled", generativeFilters: "enabled",
    generative_ai: "enabled", generativeAi: "enabled",
    prompt_filters: "enabled", promptFilters: "enabled",
    custom_appearance: "enabled", customAppearance: "enabled",
    makeover: "enabled", makeoverEnabled: "enabled",
    verified_badge: "enabled", verifiedBadge: "enabled",
    locket_views: "enabled", locketViews: "enabled",
    long_captions: "enabled", longCaptions: "enabled",
    longer_video: "enabled", longerVideo: "enabled",
    longer_videos: "enabled", longerVideos: "enabled",
    video_recording: "enabled", videoRecording: "enabled",
    video_upload: "enabled", videoUpload: "enabled",
    camera_roll_video: "enabled", cameraRollVideo: "enabled",
    unlimited_friends: "enabled", unlimitedFriends: "enabled",
    priority_support: "enabled", prioritySupport: "enabled",
    profile_badge: "enabled", profileBadge: "enabled",
    remove_ads: "enabled", removeAds: "enabled",
    video: "enabled",
    custom_widget_frames: "enabled", customWidgetFrames: "enabled",
    holiday_effects: "enabled", holidayEffects: "enabled",
    holiday_filters: "enabled", holidayFilters: "enabled",
    holiday_moments: "enabled", holidayMoments: "enabled",
    view_holiday_moments: "enabled", viewHolidayMoments: "enabled",
    can_view_holiday_effects: "enabled", canViewHolidayEffects: "enabled",
    seasonal_effects: "enabled", seasonalEffects: "enabled",
    seasonal_frames: "enabled", seasonalFrames: "enabled",
    camera_filter_holidays: "enabled", cameraFilterHolidays: "enabled",
    effects: "enabled",
    filter_packs: "enabled", filterPacks: "enabled",
    moment_effects: "enabled", momentEffects: "enabled",
    moment_reactions_effects: "enabled", momentReactionsEffects: "enabled",
    view_all_history: "enabled", viewAllHistory: "enabled",
    past_moments: "enabled", pastMoments: "enabled",
    all_access: "enabled", allAccess: "enabled",
    gold_entitlement: "enabled", goldEntitlement: "enabled",
    calendar_rewind: "enabled", calendarRewind: "enabled",
    locket_yearbook: "enabled", locketYearbook: "enabled",
    yearbook: "enabled",
    year_in_review: "enabled", yearInReview: "enabled",
    music_caption_full_preview: "enabled", musicCaptionFullPreview: "enabled",
    music_caption_lyrics: "enabled", musicCaptionLyrics: "enabled",
    celebrity_inbox: "enabled", celebrityInbox: "enabled",
    conversation_drafts: "enabled", conversationDrafts: "enabled",
    user_data_export: "enabled", userDataExport: "enabled",
    username_suggestions: "enabled", usernameSuggestions: "enabled"
  };

  var MY_VIDEO_DURATION = 60.0;
  var durationStr = "60.0";

  Object.assign(obj.entries, {
    feature_gates: mergeJsonEntry(obj.entries.feature_gates, gatesPatch),
    feature_gates_override: mergeJsonEntry(obj.entries.feature_gates_override, gatesPatch),
    upsell_features: JSON.stringify({
      app_icon_picker: true, camera_roll: true, camera_theme: true,
      locket_views: true, remove_ads: true, custom_widget_frames: true,
      holiday_effects: false, holiday_filters: false, filters: false, camera_filters: false
    }),
    paywall_presentation_config: JSON.stringify({
      uid: "paywall_testflight", onboarding: false, after_sent_moment: false,
      on_foreground: false, interval: 259200000, profile_banner: true
    }),
    history_gold_upsell_slot_config: JSON.stringify({
      appearance_probability: 0, uid: "disabled", show_first_probability: 0,
      first_slot_position: 999999, interval: 999999
    }),
    history_ads_mode: "off",
    history_ads_prefetch_count: "0",
    history_ads_dynamic_insertion: "false",
    sentry_sample_rate: "0",
    sentry_network_tracing: "false",

    // Cờ cấp cao bật AI Filter, Holiday Effects & Custom Filter
    holiday_effects_enabled: "true",
    holiday_filters_enabled: "true",
    holiday_moments_enabled: "true",
    camera_filter_holidays_enabled: "true",
    can_view_holiday_effects: "true",
    view_holiday_moments: "true",
    camera_filters_enabled: "true",
    camera_filter_sheet_enabled: "true",
    allows_custom_filters: "true",
    show_filter_button: "true",
    custom_filters_enabled: "true",
    custom_filters_unlocked: "true",
    custom_filter_quota: "9999",
    custom_filters_max_per_day: "9999",
    unlimited_custom_filters: "true",
    ai_filters_enabled: "true",
    ai_looks_enabled: "true",
    create_look_enabled: "true",
    create_looks_enabled: "true",
    generative_filters_enabled: "true",
    makeover_enabled: "true",
    custom_appearance_enabled: "true",
    share_history_prompt_enabled: "false",

    // Video 60s & Camera Styles
    camera: mergeJsonEntry(obj.entries.camera, {
      gold_max_duration: MY_VIDEO_DURATION, goldMaxDuration: MY_VIDEO_DURATION,
      max_duration: MY_VIDEO_DURATION, maxDuration: MY_VIDEO_DURATION,
      video_max_duration: MY_VIDEO_DURATION, videoMaxDuration: MY_VIDEO_DURATION,
      video_duration: MY_VIDEO_DURATION, videoDuration: MY_VIDEO_DURATION,
      ultra_wide: true, ultraWide: true, volume_button: true, flash_button: true,
      telephoto: true, filters: true, effects: true, microphone: true, sound_enabled: true
    }),
    camera_roll: mergeJsonEntry(obj.entries.camera_roll, {
      gold_max_duration: MY_VIDEO_DURATION, goldMaxDuration: MY_VIDEO_DURATION,
      video_max_duration: MY_VIDEO_DURATION, videoMaxDuration: MY_VIDEO_DURATION,
      max_duration: MY_VIDEO_DURATION, maxDuration: MY_VIDEO_DURATION,
      trim_max_duration: MY_VIDEO_DURATION, trimMaxDuration: MY_VIDEO_DURATION,
      camera_roll_max_duration: MY_VIDEO_DURATION, camera_roll_video_max_duration: MY_VIDEO_DURATION,
      maximum_duration: MY_VIDEO_DURATION, maximumDuration: MY_VIDEO_DURATION,
      max_file_size: 104857600, max_upload_bytes: 104857600, max_size_bytes: 104857600
    }),
    video_config: mergeJsonEntry(obj.entries.video_config, {
      enabled: true, max_duration: MY_VIDEO_DURATION, recording_duration: MY_VIDEO_DURATION,
      longer_videos_duration: MY_VIDEO_DURATION, camera_roll_enabled: true, max_length: MY_VIDEO_DURATION
    }),
    live_photos: JSON.stringify({ capture: true, viewing: true, catch_up: true, widget_looping_mode: "never" }),
    camera_filter_config: JSON.stringify(buildCameraFilterConfig(obj.entries.camera_filter_config)),
    camera_roll_preview_enabled: "true",
    camera_styles_enabled: "true",
    camera_styles_premium: "false",
    camera_style_entry: "true",
    camera_style_library: "true",
    camera_style_gold_badge: "true",
    camera_style_digicam: "true",
    camera_style_point_and_shoot: "true",
    camera_style_noir: "true",
    camera_style_vhs: "true",
    camera_style_disposable: "true",
    camera_style_golden_hour: "true",
    camera_style_atlas_35mm: "true",
    camera_style_home_movie: "true",
    camera_style_daydream: "true",
    camera_style_bubblegum: "true",
    camera_style_lofi: "true",
    camera_style_fisheye: "true",
    camera_style_laptop: "true",
    camera_style_cybershot_w80: "true",
    camera_style_funsaver: "true",
    camera_style_instax_mini_12: "true",
    camera_style_leica_m6: "true",
    camera_style_polaroid_600: "true",
    camera_style_quicksnap: "true",
    camera_style_ricoh_gr_iii: "true",
    camera_style_super_8: "true",
    camera_roll_video_enabled: "true",
    camera_roll_video_upload_enabled: "true",
    longer_camera_roll_videos_enabled: "true",
    longerVideosEnabled: "true",
    livePhotoCaptureEnabled: "true",
    camera_roll_video_max_duration: durationStr,
    camera_roll_max_duration: durationStr,
    max_video_duration: durationStr,
    video_max_duration: durationStr,
    video_trim_max_duration: durationStr,
    trim_max_duration: durationStr,
    gold_max_duration: durationStr,
    goldMaxDuration: durationStr,
    longer_video_duration: durationStr,
    longer_videos_duration: durationStr,
    longer_video_max_duration: durationStr,
    longer_videos_max_duration: durationStr,
    video_duration: durationStr,
    video_record_max_duration: durationStr,
    max_recorded_duration: durationStr,
    recording_max_duration: durationStr,
    maximum_duration: durationStr,
    max_file_size: "104857600",
    max_upload_bytes: "104857600",
    profile_badge_visible: "true",
    beta_features_enabled: "true",
    max_friends_count: "999999",
    friend_limit_mode: "0",
    moment_views_enabled: "true",
    record_moment_views: "true",
    notify_moment_views: "true",
    save_moment_without_watermark: "true",
    export_moment_raw_quality: "true",

    // Full Captions
    overlay_navigator_enabled: "true",
    overlays_v2_config: JSON.stringify({ suggestions_enabled: true }),
    captions_enabled: "true",
    music_caption_enabled: "true",
    music_caption_song_preview_enabled: "true",
    music_caption_full_song_preview: "true",
    music_caption_lyrics_enabled: "true",
    link_caption_enabled: "true",
    link_captions_enabled: "true",
    link_caption_link_enabled: "true",
    overlay_dynamic_captions: JSON.stringify([
      "standard", "link", "quote", "breaking_news", "poll", "color_palette", "review",
      "music", "location", "weather", "time", "streak", "star_sign", "party_time",
      "locket_count", "good_morning", "goodnight", "ootd", "miss_you", "custom", "halloween_2026"
    ]),
    overlay_items: JSON.stringify(OVERLAY_ITEMS)
  });

  var out = { body: JSON.stringify(obj), status: 200 };
  try {
    var h = ($response && $response.headers) ? Object.assign({}, $response.headers) : {};
    h["Cache-Control"] = "no-store, no-cache, must-revalidate";
    h["Pragma"] = "no-cache";
    delete h["ETag"];
    delete h["etag"];
    delete h["If-None-Match"];
    delete h["if-none-match"];
    delete h["Last-Modified"];
    delete h["last-modified"];
    h["etag"] = '"my-locket-612-' + obj.templateVersion + '-' + out.body.length.toString(16) + '"';
    out.headers = h;
  } catch (e) {}

  $done(out);
})();
