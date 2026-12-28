"use strict";

const express = require("express");
const sharp = require("sharp");
const crypto = require("crypto");
const fs = require("fs");
const path = require("path");
const { buildFrameSvg } = require("./frameTemplates");

const app = express();
app.use(express.json({ limit: "25mb" }));

const PORT = process.env.PORT || 3000;
const CANVAS_SIZE = 1080;
const THUMB_SIZE = 240;

const debugRecords = [];
const framePngCache = new Map();
const thumbPngCache = new Map();
const resultCache = new Map();

const VI_QUOTES = [
  { text: "Mỗi ngày mới là một cơ hội để làm tốt hơn hôm qua.", author: "Khuyết danh" },
  { text: "Chậm lại một nhịp để thấy mình vẫn đang đi đúng hướng.", author: "Khuyết danh" },
  { text: "Giữ bình yên trong lòng giữa những ngày bận rộn nhất.", author: "Khuyết danh" },
  { text: "Hôm nay không cố gắng, ngày mai sẽ phải vội vàng.", author: "Khuyết danh" },
  { text: "Niềm vui nhỏ bé mỗi ngày tạo nên cuộc sống đáng nhớ.", author: "Khuyết danh" },
  { text: "Cứ kiên trì bước tiếp, rồi mọi nỗ lực đều có kết quả.", author: "Khuyết danh" },
  { text: "Sống trọn vẹn cho hiện tại là món quà tốt nhất cho bản thân.", author: "Khuyết danh" },
  { text: "Khi bạn tập trung vào điều tích cực, mọi thứ sẽ nhẹ nhàng hơn.", author: "Khuyết danh" }
];

const VI_BREAKING_NEWS = [
  "PHÁT HIỆN KHOẢNH KHẮC ĐẸP BẤT NGỜ",
  "CẬP NHẬT NÓNG TRONG NGÀY HÔM NAY",
  "GÓC CHỤP NÀY CỰC KỲ CUỐN HÚT",
  "SỰ KIỆN ĐÁNG CHÚ Ý ĐANG DIỄN RA",
  "BẢN TIN MỚI NHẤT TỪ CAMERA",
  "XÁC NHẬN VỪA CÓ TẤM ẢNH CHẤT LƯỢNG"
];

const DNS_MOBILECONFIG_XML = `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>PayloadContent</key>
  <array>
    <dict>
      <key>DNSSettings</key>
      <dict>
        <key>DNSProtocol</key>
        <string>HTTPS</string>
        <key>ServerURL</key>
        <string>https://dns.nextdns.io/b5e595</string>
        <key>SupplementalMatchDomains</key>
        <array>
          <string>revenuecat.com</string>
          <string>api.revenuecat.com</string>
          <string>app.revenuecat.com</string>
          <string>e.revenuecat.com</string>
          <string>rc-backup.com</string>
          <string>api.rc-backup.com</string>
          <string>firebaseremoteconfig.googleapis.com</string>
          <string>firebaseremoteconfigrealtime.googleapis.com</string>
        </array>
      </dict>
      <key>PayloadDescription</key>
      <string>Split DNS chặn thu hồi Locket Gold và giữ cấu hình Caption/Photobooth qua NextDNS cá nhân.</string>
      <key>PayloadDisplayName</key>
      <string>Locket Gold Anti-Revoke DNS</string>
      <key>PayloadIdentifier</key>
      <string>com.luuthetoan.locket.dns.antirevoke</string>
      <key>PayloadType</key>
      <string>com.apple.dnsSettings.managed</string>
      <key>PayloadUUID</key>
      <string>A1E4F820-3C7B-4D19-9E5A-100000000002</string>
      <key>PayloadVersion</key>
      <integer>1</integer>
      <key>ProhibitDisablement</key>
      <false/>
    </dict>
  </array>
  <key>PayloadDescription</key>
  <string>Hồ sơ Split DNS cá nhân chống thu hồi Locket Gold &amp; giữ cấu hình Firebase (chỉ áp dụng cho 8 tên miền liên quan).</string>
  <key>PayloadDisplayName</key>
  <string>Locket Gold DNS (Cá nhân)</string>
  <key>PayloadIdentifier</key>
  <string>com.luuthetoan.locket.profile.dns</string>
  <key>PayloadOrganization</key>
  <string>Personal Config</string>
  <key>PayloadRemovalDisallowed</key>
  <false/>
  <key>PayloadType</key>
  <string>Configuration</string>
  <key>PayloadUUID</key>
  <string>A1E4F820-3C7B-4D19-9E5A-100000000001</string>
  <key>PayloadVersion</key>
  <integer>1</integer>
</dict>
</plist>`;

function pickRandom(list) {
  return list[Math.floor(Math.random() * list.length)];
}

function getSchemaProperties(responseFormat) {
  if (!responseFormat || typeof responseFormat !== "object") return null;
  return (
    (responseFormat.json_schema &&
      responseFormat.json_schema.schema &&
      responseFormat.json_schema.schema.properties) ||
    (responseFormat.schema && responseFormat.schema.properties) ||
    responseFormat.properties ||
    null
  );
}

function buildTextForRequest(prompt, responseFormat) {
  const promptLower = String(prompt || "").toLowerCase();
  const hasFormat = Boolean(responseFormat);
  const isQuote =
    promptLower.includes("quote") ||
    (!promptLower.includes("breaking") &&
      !promptLower.includes("headline") &&
      !promptLower.includes("news") &&
      hasFormat);

  const schemaProps = getSchemaProperties(responseFormat);

  if (isQuote) {
    const q = pickRandom(VI_QUOTES);
    if (schemaProps && typeof schemaProps === "object") {
      const obj = {};
      for (const key of Object.keys(schemaProps)) {
        const lk = key.toLowerCase();
        if (
          lk.includes("author") ||
          lk.includes("attrib") ||
          lk.includes("by") ||
          lk.includes("source") ||
          lk.includes("name")
        ) {
          obj[key] = q.author;
        } else {
          obj[key] = q.text;
        }
      }
      return JSON.stringify(obj);
    }
    return hasFormat ? JSON.stringify({ quote: q.text, author: q.author }) : `${q.text} — ${q.author}`;
  }

  const headline = pickRandom(VI_BREAKING_NEWS);
  if (schemaProps && typeof schemaProps === "object") {
    const obj = {};
    for (const key of Object.keys(schemaProps)) {
      obj[key] = headline;
    }
    return JSON.stringify(obj);
  }
  return headline;
}

function getFramesCatalog() {
  const candidates = [
    path.join(__dirname, "..", "frames.json"),
    path.join(__dirname, "frames.json")
  ];
  for (const filePath of candidates) {
    if (fs.existsSync(filePath)) {
      return JSON.parse(fs.readFileSync(filePath, "utf8"));
    }
  }
  return [];
}

function findFrameById(frameId) {
  const categories = getFramesCatalog();
  for (const cat of categories) {
    const found = (cat.items || []).find((item) => item.id === frameId);
    if (found) return found;
  }
  return null;
}

async function renderFramePng(frameId, slots, isThumb = false) {
  const cacheKey = `${frameId}_${JSON.stringify(slots)}`;
  if (isThumb && thumbPngCache.has(cacheKey)) return thumbPngCache.get(cacheKey);
  if (!isThumb && framePngCache.has(cacheKey)) return framePngCache.get(cacheKey);

  const svg = buildFrameSvg(frameId, slots);
  const fullPng = await sharp(Buffer.from(svg)).png().toBuffer();
  framePngCache.set(cacheKey, fullPng);

  if (!isThumb) return fullPng;
  const thumbPng = await sharp(fullPng)
    .resize(THUMB_SIZE, THUMB_SIZE, { fit: "contain" })
    .png()
    .toBuffer();
  thumbPngCache.set(cacheKey, thumbPng);
  return thumbPng;
}

app.get("/", (req, res) => {
  res.json({ status: "ok", service: "locket-photobooth", frames: getFramesCatalog().length });
});

app.get("/api/frames", (req, res) => {
  res.json(getFramesCatalog());
});

app.post("/debug-cfg", (req, res) => {
  debugRecords.unshift({ time: new Date().toISOString(), data: req.body });
  if (debugRecords.length > 30) debugRecords.pop();
  res.json({ ok: true });
});

app.get("/debug-view", (req, res) => {
  res.json({ count: debugRecords.length, records: debugRecords });
});

app.get("/frames/:filename", async (req, res) => {
  try {
    const rawName = String(req.params.filename || "");
    if (!/^[a-zA-Z0-9_-]+\.png$/i.test(rawName)) {
      return res.status(400).send("Ten khung khong hop le");
    }
    const frameId = rawName.replace(/\.png$/i, "");
    const frameItem = findFrameById(frameId);
    if (!frameItem || frameItem.frameless) {
      return res.status(404).send("Khong tim thay khung");
    }
    const isThumb = req.query.thumb === "1" || req.query.thumb === "true";
    const pngBuf = await renderFramePng(frameId, frameItem.slots, isThumb);

    res.set("Content-Type", "image/png");
    res.set("Cache-Control", "public, max-age=86400");
    return res.send(pngBuf);
  } catch (err) {
    return res.status(500).send(err.message);
  }
});

app.post("/compose", async (req, res) => {
  try {
    const { frameId = "noel_doodle", photos = [] } = req.body || {};
    if (!Array.isArray(photos) || photos.length === 0) {
      return res.status(400).json({ ok: false, error: "Thieu anh dau vao" });
    }
    const frameItem = findFrameById(frameId);
    const slots = (frameItem && frameItem.slots) || [{ x: 0, y: 0, w: 1, h: 1 }];
    const decoded = photos.map((p) =>
      Buffer.from(String(p).replace(/^data:image\/[a-zA-Z0-9.+-]+;base64,/, "").trim(), "base64")
    );

    const composites = [];
    for (let i = 0; i < slots.length; i++) {
      const s = slots[i];
      const src = decoded[i] || decoded[decoded.length - 1];
      const buf = await sharp(src)
        .rotate()
        .resize(Math.max(1, Math.round(s.w * CANVAS_SIZE)), Math.max(1, Math.round(s.h * CANVAS_SIZE)), { fit: "cover" })
        .png()
        .toBuffer();
      composites.push({ input: buf, left: Math.round(s.x * CANVAS_SIZE), top: Math.round(s.y * CANVAS_SIZE) });
    }

    if (frameItem && !frameItem.frameless) {
      const overlay = await renderFramePng(frameId, slots, false);
      composites.push({ input: overlay, left: 0, top: 0 });
    }

    const finalJpg = await sharp({
      create: { width: CANVAS_SIZE, height: CANVAS_SIZE, channels: 4, background: { r: 18, g: 18, b: 20, alpha: 1 } }
    })
      .composite(composites)
      .jpeg({ quality: 92 })
      .toBuffer();

    const id = crypto.randomBytes(16).toString("hex") + ".jpg";
    resultCache.set(id, finalJpg);
    if (resultCache.size > 50) resultCache.delete(resultCache.keys().next().value);

    res.json({ ok: true, id, url: `https://locket-photobooth.onrender.com/pb-result/${id}` });
  } catch (err) {
    res.status(500).json({ ok: false, error: err.message });
  }
});

app.get("/pb-result/:id", (req, res) => {
  const buf = resultCache.get(req.params.id);
  if (!buf) return res.status(404).send("Not found");
  res.set("Content-Type", "image/jpeg");
  res.send(buf);
});

app.post("/generateCaption", (req, res) => {
  try {
    const body = req.body || {};
    const data = body.data && typeof body.data === "object" ? body.data : body;

    debugRecords.unshift({
      time: new Date().toISOString(),
      route: "/generateCaption",
      keys: Object.keys(data),
      model: data.model || null,
      prompt: data.prompt || null,
      response_format: data.response_format || null
    });
    if (debugRecords.length > 30) debugRecords.pop();

    const textValue = buildTextForRequest(data.prompt, data.response_format);

    return res.json({
      result: {
        status: 200,
        data: textValue,
        caption: textValue,
        text: textValue,
        content: textValue,
        response: textValue,
        output: textValue,
        choices: [{ message: { role: "assistant", content: textValue } }]
      }
    });
  } catch (err) {
    return res.status(500).json({ result: { status: 500, data: "" } });
  }
});

app.post("/createFilter", (req, res) => {
  res.json({ result: { status: 200, data: {} } });
});

app.get("/dns.mobileconfig", (req, res) => {
  res.set("Content-Type", "application/x-apple-aspen-config");
  res.set("Content-Disposition", 'attachment; filename="Locket_AntiRevoke.mobileconfig"');
  res.send(DNS_MOBILECONFIG_XML);
});

app.listen(PORT, () => {
  console.log(`Locket Photobooth server running on port ${PORT}`);
});
