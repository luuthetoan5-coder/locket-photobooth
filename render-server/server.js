const express = require("express");
const sharp = require("sharp");
const crypto = require("crypto");

const app = express();
app.use(express.json({ limit: "25mb" }));

const PORT = process.env.PORT || 3000;
const GITHUB_RAW =
  "https://raw.githubusercontent.com/luuthetoan5-coder/locket-photobooth/main";

// Bộ nhớ tạm trên RAM (tự dọn sau 10 phút để tránh đầy RAM gói Free)
const resultCache = new Map();
const shotSessions = new Map();

function saveResultImage(buffer) {
  const id = crypto.randomBytes(16).toString("hex") + ".jpg";
  resultCache.set(id, { buffer, createdAt: Date.now() });

  // Dọn các ảnh quá 10 phút
  const now = Date.now();
  for (const [key, val] of resultCache.entries()) {
    if (now - val.createdAt > 10 * 60 * 1000) {
      resultCache.delete(key);
    }
  }
  return id;
}

async function fetchFramesConfig() {
  const res = await fetch(`${GITHUB_RAW}/frames.json`);
  if (!res.ok) return [];
  return res.json();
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
    if (!res.ok) throw new Error("Không tải được ảnh nguồn");
    return Buffer.from(await res.arrayBuffer());
  }
  throw new Error("Thiếu dữ liệu ảnh đầu vào");
}

// 1. Kiểm tra server đang sống
app.get("/", (req, res) => {
  res.json({ status: "ok", service: "locket-photobooth-render" });
});

// 2. Ghép ảnh Photobooth theo khung PNG từ frames.json
app.post("/generateFilteredImage", async (req, res) => {
  try {
    const body = req.body || {};
    const data = body.data || body;
    const frameId = data.filter_id || data.style_id || data.frame_id || "noel_doodle";
    const sessionKey = `${data.user_id || "default"}_${frameId}`;

    const inputBuf = await loadInputImage(body);
    const frameItem = await findFrameById(frameId);

    const slots = frameItem?.slots || [
      { x: 0.05, y: 0.05, w: 0.43, h: 0.43 },
      { x: 0.52, y: 0.05, w: 0.43, h: 0.43 },
      { x: 0.05, y: 0.52, w: 0.43, h: 0.43 },
      { x: 0.52, y: 0.52, w: 0.43, h: 0.43 }
    ];

    // Tích lũy ảnh chụp liên tiếp cho đủ số ô của khung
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

      // Nếu chưa chụp đủ số ô, lặp tạm ảnh mới nhất để khung không bị đen
      const sourceBuf = shots[i] || shots[shots.length - 1];
      const resized = await sharp(sourceBuf)
        .rotate()
        .resize(width, height, { fit: "cover" })
        .toBuffer();

      composites.push({ input: resized, left, top });
    }

    // Phủ khung PNG trong suốt lên trên cùng nếu có link ảnh hợp lệ
    if (frameItem?.frame_url) {
      try {
        const frameRes = await fetch(frameItem.frame_url);
        if (frameRes.ok) {
          const frameBuf = Buffer.from(await frameRes.arrayBuffer());
          const overlay = await sharp(frameBuf)
            .resize(SIZE, SIZE, { fit: "fill" })
            .png()
            .toBuffer();
          composites.push({ input: overlay, left: 0, top: 0 });
        }
      } catch (e) {}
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

    // Đủ số ô thì xóa phiên để lần sau chụp bộ mới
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

// 3. Trả ảnh Photobooth đã ghép về app Locket
app.get("/pb-result/:id", (req, res) => {
  const item = resultCache.get(req.params.id);
  if (!item) return res.status(404).send("Ảnh đã hết hạn");
  res.set("Content-Type", "image/jpeg");
  res.send(item.buffer);
});

// 4. Tạo Caption tùy chỉnh (Quote / Breaking News)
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

// 5. Nút "Tạo diện mạo" (createFilter)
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

app.listen(PORT, () => {
  console.log(`Locket Photobooth server running on port ${PORT}`);
});
