const RENDER_SERVER = "https://locket-photobooth.onrender.com";

if (!$request.body) {
  $done({});
}

try {
  const parsed = JSON.parse($request.body);
  const data = parsed.data || parsed;
  const filterId = data.filter_id || data.style_id || data.frame_id || "";

  // Danh sách ID khung Photobooth khớp với frames.json
  const customFrames = ["noel_doodle", "day_to_hong", "khen_che", "melody_pink"];
  const isCustom =
    customFrames.includes(filterId) || String(filterId).startsWith("pb_");

  if (!isCustom) {
    $done({});
  } else {
    $httpClient.post(
      {
        url: `${RENDER_SERVER}/generateFilteredImage`,
        headers: { "Content-Type": "application/json" },
        body: $request.body
      },
      (err, resp, responseBody) => {
        if (err || !responseBody) {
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
