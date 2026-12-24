if (!$request.body) {
  $done({});
}

const PRESETS = {
  hong: { colors: ["#FF758C", "#FF7EB3"], textColor: "#FFFFFFE6", icon: "🌸" },
  xanh: { colors: ["#2193B0", "#6DD5ED"], textColor: "#FFFFFFE6", icon: "🌊" },
  vang: { colors: ["#F7971E", "#FFD200"], textColor: "#1A1A1AE6", icon: "✨" },
  tim:  { colors: ["#8E2DE2", "#4A00E0"], textColor: "#FFFFFFE6", icon: "💜" },
  den:  { colors: ["#232526", "#414345"], textColor: "#FFFFFFE6", icon: "🖤" },
  gold: { colors: ["#D4AF37", "#F9E29C"], textColor: "#1A1A1AE6", icon: "👑" }
};

try {
  const payload = JSON.parse($request.body);

  if (payload && payload.data) {
    const overlays = Array.isArray(payload.data.overlays) ? payload.data.overlays : [];
    const capIdx = overlays.findIndex(o => o.overlay_type === "caption");
    let rawText = payload.data.caption || "";

    if (!rawText && capIdx !== -1 && overlays[capIdx].data) {
      rawText = overlays[capIdx].data.text || "";
    }

    const match = rawText.match(/^\[([^\]]+)\]\s*(.*)$/s);
    if (match) {
      const tag = match[1].trim().toLowerCase();
      const cleanText = match[2].trim();

      let colors = ["#232526", "#414345"];
      let textColor = "#FFFFFFE6";
      let iconEmoji = "";

      if (PRESETS[tag]) {
        colors = PRESETS[tag].colors;
        textColor = PRESETS[tag].textColor;
        iconEmoji = PRESETS[tag].icon;
      } else if (tag.includes("#")) {
        const hexList = tag
          .split(",")
          .map(s => s.trim())
          .filter(s => /^#[0-9a-f]{6,8}$/i.test(s));
        if (hexList.length > 0) {
          colors = hexList.length === 1 ? [hexList[0], hexList[0]] : hexList.slice(0, 2);
        }
      }

      const customOverlay = {
        overlay_id: "caption:standard",
        overlay_type: "caption",
        alt_text: cleanText,
        data: {
          text: cleanText,
          text_color: textColor,
          type: "standard",
          max_lines: 4,
          background: {
            material_blur: "ultra_thin",
            colors: colors
          }
        }
      };

      if (iconEmoji) {
        customOverlay.data.icon = { type: "emoji", data: iconEmoji };
      }

      payload.data.caption = cleanText;
      if (capIdx !== -1) {
        overlays[capIdx] = customOverlay;
      } else {
        overlays.push(customOverlay);
      }
      payload.data.overlays = overlays;
    }
  }

  $done({ body: JSON.stringify(payload) });
} catch (e) {
  $done({});
}
