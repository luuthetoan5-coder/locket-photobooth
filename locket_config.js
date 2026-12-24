const url = $request.url || "";
const ua = $request.headers["User-Agent"] || $request.headers["user-agent"] || "";
let body = $response.body;

if (body && (url.includes("locket") || ua.toLowerCase().includes("locket"))) {
  try {
    const cfg = JSON.parse(body);

    if (cfg && cfg.entries && typeof cfg.entries === "object") {
      // Bật các cờ tính năng Camera Styles / AI Looks / Caption nếu tồn tại trong cấu hình
      const forceTrueKeys = [
        "enable_ai_looks",
        "enable_camera_styles",
        "enable_custom_captions",
        "enable_photobooth",
        "is_gold_enabled"
      ];

      for (const key of Object.keys(cfg.entries)) {
        const lower = key.toLowerCase();
        if (
          forceTrueKeys.includes(lower) ||
          (lower.includes("photobooth") && lower.includes("enable")) ||
          (lower.includes("caption") && lower.includes("enable"))
        ) {
          cfg.entries[key] = "true";
        }
      }

      body = JSON.stringify(cfg);
    }
  } catch (e) {}
}

$done({ body });
