const express = require("express");
const sharp = require("sharp");
const crypto = require("crypto");

const app = express();
app.use(express.json({ limit: "25mb" }));

const PORT = process.env.PORT || 3000;
const GITHUB_RAW =
  "https://raw.githubusercontent.com/luuthetoan5-coder/locket-photobooth/main";

const resultCache = new Map();
const shotSessions = new Map();
const framePngCache = new Map();
const debugRecords = [];

const DEFAULT_SLOTS = {
  noel_doodle: [
    { x: 0.08, y: 0.14, w: 0.40, h: 0.36 },
    { x: 0.52, y: 0.14, w: 0.40, h: 0.36 },
    { x: 0.08, y: 0.54, w: 0.40, h: 0.36 },
    { x: 0.52, y: 0.54, w: 0.40, h: 0.36 }
  ],
  day_to_hong: [
    { x: 0.06, y: 0.18, w: 0.42, h: 0.64 },
    { x: 0.52, y: 0.18, w: 0.42, h: 0.64 }
  ],
  khen_che: [
    { x: 0.50, y: 0.00, w: 0.50, h: 0.50 },
    { x: 0.50, y: 0.50, w: 0.50, h: 0.50 }
  ],
  melody_pink: [
    { x: 0.07, y: 0.07, w: 0.41, h: 0.41 },
    { x: 0.52, y: 0.07, w: 0.41, h: 0.41 },
    { x: 0.07, y: 0.52, w: 0.41, h: 0.41 },
    { x: 0.52, y: 0.52, w: 0.41, h: 0.41 }
  ]
};

function drawBow(cx, cy, scale = 1, fill = "#FF6B9E", stroke = "#FFFFFF") {
  return `
    <g transform="translate(${cx},${cy}) scale(${scale})">
      <path d="M-4,-6 C-34,-34 -56,-14 -44,8 C-34,26 -10,16 -4,4 Z" fill="${fill}" stroke="${stroke}" stroke-width="4"/>
      <path d="M4,-6 C34,-34 56,-14 44,8 C34,26 10,16 4,4 Z" fill="${fill}" stroke="${stroke}" stroke-width="4"/>
      <path d="M-8,8 L-26,42 L-6,32 Z" fill="${fill}" stroke="${stroke}" stroke-width="3"/>
      <path d="M8,8 L26,42 L6,32 Z" fill="${fill}" stroke="${stroke}" stroke-width="3"/>
      <circle cx="0" cy="0" r="11" fill="${fill}" stroke="${stroke}" stroke-width="4"/>
    </g>
  `;
}

function drawHeart(cx, cy, scale = 1, fill = "#FF5C8A") {
  return `
    <path transform="translate(${cx},${cy}) scale(${scale})"
      d="M0,14 C0,14 -20,0 -20,-10 C-20,-18 -13,-22 -7,-22 C-2,-22 0,-18 0,-15 C0,-18 2,-22 7,-22 C13,-22 20,-18 20,-10 C20,0 0,14 0,14 Z"
      fill="${fill}"/>
  `;
}

function drawPineTree(cx, cy, scale = 1) {
  return `
    <g transform="translate(${cx},${cy}) scale(${scale})">
      <rect x="-7" y="24" width="14" height="16" rx="3" fill="#795548"/>
      <polygon points="0,-34 -28,4 28,4" fill="#2E7D32"/>
      <polygon points="0,-16 -34,26 34,26" fill="#388E3C"/>
      <circle cx="0" cy="-36" r="7" fill="#FFD54F"/>
      <circle cx="-10" cy="10" r="4" fill="#EF5350"/>
      <circle cx="12" cy="16" r="4" fill="#FFD54F"/>
    </g>
  `;
}

function buildFrameSvg(frameId, slots) {
  const S = 1080;
  const rx = frameId === "khen_che" ? 0 : 26;

  const maskRects = slots
    .map((s) => {
      const x = Math.round(s.x * S);
      const y = Math.round(s.y * S);
      const w = Math.round(s.w * S);
      const h = Math.round(s.h * S);
      return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="black"/>`;
    })
    .join("");

  const slotBorders = (color, width = 10) =>
    slots
      .map((s) => {
        const x = Math.round(s.x * S);
        const y = Math.round(s.y * S);
        const w = Math.round(s.w * S);
        const h = Math.round(s.h * S);
        return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="none" stroke="${color}" stroke-width="${width}"/>`;
      })
      .join("");

  if (frameId === "noel_doodle") {
    return `
      <svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1080" viewBox="0 0 1080 1080">
        <defs>
          <pattern id="stripes" width="40" height="40" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <rect width="20" height="40" fill="#D9383A"/>
            <rect x="20" width="20" height="40" fill="#2E7D32"/>
          </pattern>
          <mask id="cutout">
            <rect width="1080" height="1080" fill="white"/>
            ${maskRects}
          </mask>
        </defs>
        <g mask="url(#cutout)">
          <rect width="1080" height="1080" fill="url(#stripes)"/>
          <rect x="24" y="24" width="1032" height="1032" rx="34" fill="#FFFDF6"/>
        </g>
        ${slotBorders("#D9383A", 10)}
        <rect x="250" y="38" width="580" height="76" rx="38" fill="#D9383A"/>
        <text x="540" y="90" text-anchor="middle" font-family="sans-serif" font-size="40" font-weight="800" fill="#FFFFFF" letter-spacing="3">MERRY CHRISTMAS</text>
        ${drawPineTree(145, 76, 1.05)}
        ${drawPineTree(935, 76, 1.05)}
        <circle cx="540" cy="540" r="24" fill="#FFFDF6" stroke="#2E7D32" stroke-width="6"/>
        <circle cx="540" cy="540" r="10" fill="#D9383A"/>
        <circle cx="150" cy="1024" r="9" fill="#D9383A"/>
        <circle cx="174" cy="1024" r="9" fill="#2E7D32"/>
        <circle cx="906" cy="1024" r="9" fill="#2E7D32"/>
        <circle cx="930" cy="1024" r="9" fill="#D9383A"/>
        <text x="540" y="1036" text-anchor="middle" font-family="sans-serif" font-size="30" font-weight="700" fill="#2E7D32" letter-spacing="4">NOEL DOODLE 2026</text>
      </svg>`;
  }

  if (frameId === "day_to_hong") {
    return `
      <svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1080" viewBox="0 0 1080 1080">
        <defs>
          <mask id="cutout">
            <rect width="1080" height="1080" fill="white"/>
            ${maskRects}
          </mask>
        </defs>
        <g mask="url(#cutout)">
          <rect width="1080" height="1080" fill="#FFE6EE"/>
          <rect x="26" y="26" width="1028" height="1028" rx="40" fill="none" stroke="#F06292" stroke-width="6" stroke-dasharray="18 14"/>
        </g>
        ${slotBorders("#FFFFFF", 14)}
        ${slotBorders("#F06292", 5)}
        <rect x="290" y="56" width="500" height="78" rx="39" fill="#FFFFFF" stroke="#F06292" stroke-width="5"/>
        <text x="540" y="109" text-anchor="middle" font-family="sans-serif" font-size="38" font-weight="800" fill="#E91E63" letter-spacing="4">DAY TO HONG</text>
        <path d="M480,540 C510,500 570,580 600,540" fill="none" stroke="#E53935" stroke-width="9" stroke-linecap="round"/>
        ${drawBow(540, 540, 1.05, "#E53935", "#FFFFFF")}
        ${drawHeart(180, 96, 1.3, "#F06292")}
        ${drawHeart(900, 96, 1.3, "#F06292")}
        ${drawHeart(320, 975, 1.1, "#EC407A")}
        ${drawHeart(540, 975, 1.4, "#E53935")}
        ${drawHeart(760, 975, 1.1, "#EC407A")}
      </svg>`;
  }

  if (frameId === "khen_che") {
    return `
      <svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1080" viewBox="0 0 1080 1080">
        <defs>
          <mask id="cutout">
            <rect width="1080" height="1080" fill="white"/>
            ${maskRects}
          </mask>
        </defs>
        <g mask="url(#cutout)">
          <rect x="0" y="0" width="540" height="540" fill="#FF6B6B"/>
          <rect x="0" y="540" width="540" height="540" fill="#4CAF50"/>
        </g>
        <circle cx="270" cy="220" r="112" fill="#FFFFFF"/>
        <line x1="220" y1="170" x2="320" y2="270" stroke="#E53935" stroke-width="24" stroke-linecap="round"/>
        <line x1="320" y1="170" x2="220" y2="270" stroke="#E53935" stroke-width="24" stroke-linecap="round"/>
        <text x="270" y="420" text-anchor="middle" font-family="sans-serif" font-size="64" font-weight="900" fill="#FFFFFF" letter-spacing="4">CHE</text>

        <circle cx="270" cy="760" r="112" fill="#FFFFFF"/>
        <polyline points="212,764 252,804 334,716" fill="none" stroke="#2E7D32" stroke-width="24" stroke-linecap="round" stroke-linejoin="round"/>
        <text x="270" y="960" text-anchor="middle" font-family="sans-serif" font-size="64" font-weight="900" fill="#FFFFFF" letter-spacing="4">KHEN</text>

        <line x1="540" y1="0" x2="540" y2="1080" stroke="#18181B" stroke-width="14"/>
        <line x1="0" y1="540" x2="1080" y2="540" stroke="#18181B" stroke-width="14"/>
        <rect x="7" y="7" width="1066" height="1066" fill="none" stroke="#18181B" stroke-width="14"/>
      </svg>`;
  }

  if (frameId === "melody_pink") {
    return `
      <svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1080" viewBox="0 0 1080 1080">
        <defs>
          <pattern id="dots" width="44" height="44" patternUnits="userSpaceOnUse">
            <rect width="44" height="44" fill="#FFD6E8"/>
            <circle cx="22" cy="22" r="7" fill="#FFFFFF" opacity="0.75"/>
          </pattern>
          <mask id="cutout">
            <rect width="1080" height="1080" fill="white"/>
            ${maskRects}
          </mask>
        </defs>
        <g mask="url(#cutout)">
          <rect width="1080" height="1080" fill="url(#dots)"/>
          <rect x="20" y="20" width="1040" height="1040" rx="44" fill="none" stroke="#FF85B3" stroke-width="10"/>
        </g>
        ${slotBorders("#FFFFFF", 14)}
        ${slotBorders("#FF7EB3", 6)}
        ${drawBow(540, 540, 1.35, "#FF5C99", "#FFFFFF")}
        ${drawBow(92, 92, 0.85, "#FF85B3", "#FFFFFF")}
        ${drawBow(988, 92, 0.85, "#FF85B3", "#FFFFFF")}
        ${drawBow(92, 988, 0.85, "#FF85B3", "#FFFFFF")}
        ${drawBow(988, 988, 0.85, "#FF85B3", "#FFFFFF")}
        ${drawHeart(540, 44, 1.0, "#FF5C99")}
        ${drawHeart(540, 1044, 1.0, "#FF5C99")}
      </svg>`;
  }

  return null;
}

async function renderBuiltinFramePng(frameId, slots) {
  const cacheKey = `${frameId}_${JSON.stringify(slots)}`;
  if (framePngCache.has(cacheKey)) return framePngCache.get(cacheKey);
  const svg = buildFrameSvg(frameId, slots);
  if (!svg) return null;
  const buf = await sharp(Buffer.from(svg)).png().toBuffer();
  framePngCache.set(cacheKey, buf);
  return buf;
}

function saveResultImage(buffer) {
  const id = crypto.randomBytes(16).toString("hex") + ".jpg";
  resultCache.set(id, { buffer, createdAt: Date.now() });

  const now = Date.now();
  for (const [key, val] of resultCache.entries()) {
    if (now - val.createdAt > 10 * 60 * 1000) {
      resultCache.delete(key);
    }
  }
  return id;
}

async function fetchFramesConfig() {
  try {
    const res = await fetch(`${GITHUB_RAW}/frames.json`);
    if (!res.ok) return [];
    return res.json();
  } catch (e) {
    return [];
  }
}

async function findFrameById(frameId) {
  const categories = await fetchFramesConfig();
  for (const cat of categories) {
    const found = (cat.items || []).find((item) => item.id === frameId);
    if (found) return found;
  }
  return null;
}

async function loadInputImage(payload) {
  const data = payload.data || payload;
  const base64 = data.image_base64 || data.image || data.photo;
  const imageUrl = data.image_url || data.photo_url || data.url;

  if (base64 && typeof base64 === "string") {
    const clean = base64.replace(/^data:image\/\w+;base64,/, "");
    return Buffer.from(clean, "base64");
  }
  if (imageUrl && typeof imageUrl === "string") {
    const res = await fetch(imageUrl);
    if (!res.ok) throw new Error("Khong tai duoc anh nguon");
    return Buffer.from(await res.arrayBuffer());
  }
  throw new Error("Thieu du lieu anh dau vao");
}

// 1. Kiểm tra server đang hoạt động
app.get("/", (req, res) => {
  res.json({
    status: "ok",
    service: "locket-photobooth-render",
    frames: Object.keys(DEFAULT_SLOTS).map((id) => `/frames/${id}.png`)
  });
});

// 2. Xuất ảnh khung PNG trong suốt (1080x1080) trực tiếp từ server
app.get("/frames/:filename", async (req, res) => {
  try {
    const frameId = req.params.filename.replace(/\.png$/i, "");
    const frameItem = await findFrameById(frameId);
    const slots = frameItem?.slots || DEFAULT_SLOTS[frameId];
    if (!slots) return res.status(404).send("Frame not found");

    const pngBuf = await renderBuiltinFramePng(frameId, slots);
    if (!pngBuf) return res.status(404).send("Frame template not found");

    res.set("Content-Type", "image/png");
    res.set("Cache-Control", "public, max-age=86400");
    res.send(pngBuf);
  } catch (err) {
    res.status(500).send(err.message);
  }
});

// 3. Ghép ảnh Photobooth theo khung PNG
app.post("/generateFilteredImage", async (req, res) => {
  try {
    const body = req.body || {};
    const data = body.data || body;
    const frameId =
      data.filter_id || data.style_id || data.look_id || data.frame_id || "noel_doodle";
    const sessionKey = `${data.user_id || "default"}_${frameId}`;

    const inputBuf = await loadInputImage(body);
    const frameItem = await findFrameById(frameId);
    const slots = frameItem?.slots || DEFAULT_SLOTS[frameId] || DEFAULT_SLOTS.noel_doodle;

    let shots = shotSessions.get(sessionKey) || [];
    shots.push(inputBuf);
    if (shots.length > slots.length) {
      shots = [inputBuf];
    }
    shotSessions.set(sessionKey, shots);

    const SIZE = 1080;
    const composites = [];

    for (let i = 0; i < slots.length; i++) {
      const slot = slots[i];
      const left = Math.round(slot.x * SIZE);
      const top = Math.round(slot.y * SIZE);
      const width = Math.round(slot.w * SIZE);
      const height = Math.round(slot.h * SIZE);

      const sourceBuf = shots[i] || shots[shots.length - 1];
      const resized = await sharp(sourceBuf)
        .rotate()
        .resize(width, height, { fit: "cover" })
        .toBuffer();

      composites.push({ input: resized, left, top });
    }

    let overlayBuf = null;
    if (
      frameItem?.frame_url &&
      !frameItem.frame_url.includes("locket-photobooth.onrender.com")
    ) {
      try {
        const frameRes = await fetch(frameItem.frame_url);
        if (frameRes.ok) {
          const raw = Buffer.from(await frameRes.arrayBuffer());
          overlayBuf = await sharp(raw).resize(SIZE, SIZE, { fit: "fill" }).png().toBuffer();
        }
      } catch (e) {}
    }
    if (!overlayBuf) {
      overlayBuf = await renderBuiltinFramePng(frameId, slots);
    }
    if (overlayBuf) {
      composites.push({ input: overlayBuf, left: 0, top: 0 });
    }

    const finalBuffer = await sharp({
      create: {
        width: SIZE,
        height: SIZE,
        channels: 4,
        background: { r: 18, g: 18, b: 20, alpha: 1 }
      }
    })
      .composite(composites)
      .jpeg({ quality: 90 })
      .toBuffer();

    if (shots.length >= slots.length) {
      shotSessions.delete(sessionKey);
    }

    const fileId = saveResultImage(finalBuffer);
    const resultUrl = `https://api.locketcamera.com/media/pb-result/${fileId}`;

    res.json({
      result: {
        status: 200,
        image_url: resultUrl,
        filtered_image_url: resultUrl,
        shot_progress: `${Math.min(shots.length, slots.length)}/${slots.length}`
      }
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 4. Trả ảnh Photobooth đã ghép về app Locket
app.get("/pb-result/:id", (req, res) => {
  const item = resultCache.get(req.params.id);
  if (!item) return res.status(404).send("Anh da het han");
  res.set("Content-Type", "image/jpeg");
  res.send(item.buffer);
});

// 5. Tạo Caption tùy chỉnh
const CUSTOM_CAPTIONS = [
  "Hôm nay trời đẹp quá ✨",
  "TIN NÓNG: Đang rất vui 📰",
  "Check-in cùng hội bạn thân 📸",
  "Khoảnh khắc đáng nhớ 🌸"
];

app.post("/generateCaption", (req, res) => {
  const data = req.body?.data || req.body || {};
  const prompt = (data.prompt || "").trim();
  const caption =
    prompt || CUSTOM_CAPTIONS[Math.floor(Math.random() * CUSTOM_CAPTIONS.length)];

  res.json({
    result: {
      status: 200,
      caption,
      captions: CUSTOM_CAPTIONS
    }
  });
});

// 6. Nút "Tạo diện mạo"
app.post("/createFilter", (req, res) => {
  const data = req.body?.data || req.body || {};
  res.json({
    result: {
      status: 200,
      id: `pb_custom_${Date.now()}`,
      name: data.name || "Diện mạo tự tạo",
      active: true
    }
  });
});

// 7. Cổng chẩn đoán xem cấu trúc Firebase & Badge trên trình duyệt
app.post("/debug-cfg", (req, res) => {
  debugRecords.unshift({
    time: new Date().toISOString(),
    data: req.body
  });
  if (debugRecords.length > 15) debugRecords.pop();
  res.json({ ok: true });
});

app.get("/debug-view", (req, res) => {
  res.set("Content-Type", "application/json; charset=utf-8");
  res.send(JSON.stringify({ count: debugRecords.length, records: debugRecords }, null, 2));
});

app.listen(PORT, () => {
  console.log(`Locket Photobooth server running on port ${PORT}`);
});
