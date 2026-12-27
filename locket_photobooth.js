const RENDER_SERVER = "https://locket-photobooth.onrender.com";

const CUSTOM_FRAMES = [
  "hpu2_red", "hpu2_pink", "hpu2_single",
  "tet_an_khang", "tet_ao_dai", "tet_meo_dao", "tet_meo_lixi", "tet_mua_lan",
  "vang_trang_ngot_ngao", "noel_santa", "noel_cay_thong", "noel_candy", "noel_gui_santa", "noel_doodle",
  "day_to_hong", "khen_che", "melody_pink",
  "classic_single"
];

// Chỉ xử lý pha http-request; bỏ qua pha http-response để tránh gọi trùng
if (typeof $response !== "undefined" || !$request || !$request.body) {
  $done({});
} else {
  try {
    const parsed = JSON.parse($request.body);
    const data = parsed.data || parsed;
    const filterId = String(data.filter_id || data.style_id || data.frame_id || "");

    const isCustom = CUSTOM_FRAMES.includes(filterId) || filterId.startsWith("pb_");
    if (!isCustom) {
      $done({});
    } else {
      $httpClient.post(
        {
          url: `${RENDER_SERVER}/generateFilteredImage`,
          headers: { "Content-Type": "application/json" },
          body: $request.body,
          timeout: 55
        },
        (err, resp, responseBody) => {
          const status = resp ? Number(resp.status || resp.statusCode || 0) : 0;
          if (err || status !== 200 || !responseBody) {
            $done({});
            return;
          }
          try {
            JSON.parse(responseBody);
          } catch (e) {
            $done({});
            return;
          }
          $done({
            response: {
              status: 200,
              headers: { "Content-Type": "application/json" },
              body: responseBody
            }
          });
        }
      );
    }
  } catch (e) {
    $done({});
  }
}
