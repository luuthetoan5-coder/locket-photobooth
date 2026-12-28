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
const GEMINI_API_KEY = (process.env.GEMINI_API_KEY || "").trim();
const GEMINI_MODEL = (process.env.GEMINI_MODEL || "gemini-2.5-flash").trim();
const AI_TIMEOUT_MS = 10000;

const framePngCache = new Map();
const thumbPngCache = new Map();
const resultCache = new Map();

const QUOTE_CATEGORIES = [
  "pop_music",
  "greek_philosophy",
  "famous_modern_figures",
  "film_and_tv",
  "athlete"
];

const VI_QUOTES_BY_CATEGORY = {
  pop_music: [
    { quote: "Mang tiền về cho mẹ, đừng mang ưu phiền về cho mẹ.", attribution: "Đen Vâu" },
    { quote: "Muốn ngồi ở một vị trí không ai ngồi được thì phải chịu cảm giác không ai chịu được.", attribution: "Sơn Tùng M-TP" },
    { quote: "Đi về nhà, mọi muộn phiền rồi cũng qua.", attribution: "Đen Vâu" },
    { quote: "Cứ chill thôi, chuyện gì đến rồi sẽ đến.", attribution: "Chillies" },
    { quote: "Đôi khi mình chỉ cần một ngày thật bình yên để sạc lại năng lượng.", attribution: "Nhạc Chill" }
  ],
  greek_philosophy: [
    { quote: "Điều duy nhất tôi biết là tôi không biết gì cả.", attribution: "Socrates" },
    { quote: "Hạnh phúc phụ thuộc vào chính bản thân ta.", attribution: "Aristotle" },
    { quote: "Không phải chuyện gì xảy ra, mà là cách ta phản ứng với nó.", attribution: "Epictetus" },
    { quote: "Kẻ khôn ngoan nói vì có điều cần nói.", attribution: "Plato" },
    { quote: "Đừng làm hỏng thứ mình đang có bằng cách thèm muốn thứ chưa có.", attribution: "Epicurus" }
  ],
  famous_modern_figures: [
    { quote: "Đừng so sánh mình với ai khác; làm thế là tự xúc phạm bản thân.", attribution: "Bill Gates" },
    { quote: "Hãy cứ khát khao, hãy cứ dại khờ.", attribution: "Steve Jobs" },
    { quote: "Cuộc sống giống như đi xe đạp, muốn giữ thăng bằng phải tiếp tục di chuyển.", attribution: "Albert Einstein" },
    { quote: "Hôm nay khắc nghiệt, ngày mai càng khắc nghiệt hơn, ngày kia sẽ tuyệt vời.", attribution: "Jack Ma" },
    { quote: "Chậm lại một nhịp để thấy mình vẫn đang đi đúng hướng.", attribution: "Khuyết danh" }
  ],
  film_and_tv: [
    { quote: "Cuộc đời như hộp sô-cô-la, bạn chẳng bao giờ biết mình sẽ bốc trúng viên nào.", attribution: "Forrest Gump" },
    { quote: "Sức mạnh càng lớn, trách nhiệm càng cao.", attribution: "Spider-Man" },
    { quote: "Cứ bơi tiếp đi, cứ bơi tiếp đi.", attribution: "Finding Nemo" },
    { quote: "Hôm nay chưa xong thì để mai tính tiếp.", attribution: "Phim Đời Thường" },
    { quote: "Bình tĩnh tự tin, không cay cú.", attribution: "Hài Kinh Điển" }
  ],
  athlete: [
    { quote: "Tài năng mà không chăm chỉ thì chẳng là gì cả.", attribution: "Cristiano Ronaldo" },
    { quote: "Tôi đã bỏ lỡ hơn 9.000 cú ném, và đó là lý do tôi thành công.", attribution: "Michael Jordan" },
    { quote: "Nghỉ ngơi ở cuối chặng đường, đừng nghỉ ở giữa đường.", attribution: "Kobe Bryant" },
    { quote: "Bắt đầu sớm hơn, ở lại muộn hơn, ngày qua ngày.", attribution: "Lionel Messi" },
    { quote: "Bay như bướm, chích như ong.", attribution: "Muhammad Ali" }
  ]
};

const VI_BREAKING_NEWS = [
  "PHÁT HIỆN KHOẢNH KHẮC ĐỈNH CHÓP TRONG NGÀY",
  "CẬP NHẬT KHẨN: GIAO DIỆN NÀY QUÁ ỔN ÁP",
  "CẢNH BÁO: ĐỘ CHẤT VƯỢT MỨC CHO PHÉP",
  "TIN NÓNG: NHÂN VẬT CHÍNH VỪA XUẤT HIỆN",
  "XÁC NHẬN CÓ BIẾN CỰC MẠNH TẠI GÓC MÁY NÀY",
  "CAMERA GHI LẠI KHOẢNH KHẮC HIẾM CÓ KHÓ TÌM",
  "PHÓNG VIÊN HIỆN TRƯỜNG BÁO CÁO: QUÁ ĐẸP",
  "ĐỘT NHẬP HIỆN TRƯỜNG VỚI BỨC ẢNH GÂY BÃO",
  "TIN VỪA NHẬN: HÔM NAY VIBE CỰC KỲ CUỐN",
  "THÔNG BÁO KHẨN: ĐỀ NGHỊ LƯU NGAY KHOẢNH KHẮC NÀY"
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

function buildFallbackQuotes() {
  return QUOTE_CATEGORIES.map((category) => {
    const picked = pickRandom(VI_QUOTES_BY_CATEGORY[category]);
    return {
      category,
      quote: picked.quote,
      attribution: picked.attribution
    };
  });
}

function parseBase64Image(raw) {
  if (!raw || typeof raw !== "string") return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const match = /^data:(image\/[a-zA-Z0-9.+-]+);base64,(.*)$/s.exec(trimmed);
  if (match) {
    return { mimeType: match[1], data: match[2].replace(/\s+/g, "") };
  }
  return { mimeType: "image/jpeg", data: trimmed.replace(/\s+/g, "") };
}

async function callGeminiVision({ prompt, imageBase64, jsonSchema }) {
  if (!GEMINI_API_KEY) return null;
  const parsedImg = parseBase64Image(imageBase64);
  if (!parsedImg) return null;

  const parts = [
    { text: prompt },
    { inline_data: { mime_type: parsedImg.mimeType, data: parsedImg.data } }
  ];

  const generationConfig = {
    temperature: 0.9,
    maxOutputTokens: jsonSchema ? 700 : 80
  };

  if (GEMINI_MODEL.includes("2.5")) {
    generationConfig.thinkingConfig = { thinkingBudget: 0 };
  }

  if (jsonSchema) {
    generationConfig.responseMimeType = "application/json";
    generationConfig.responseSchema = jsonSchema;
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), AI_TIMEOUT_MS);

  try {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(GEMINI_MODEL)}:generateContent`;
    const resp = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": GEMINI_API_KEY
      },
      body: JSON.stringify({
        contents: [{ role: "user", parts }],
        generationConfig
      }),
      signal: controller.signal
    });

    if (!resp.ok) {
      const errText = await resp.text().catch(() => "");
      console.error(`Gemini HTTP ${resp.status}: ${errText.slice(0, 200)}`);
      return null;
    }

    const json = await resp.json();
    const outParts =
      json &&
      json.candidates &&
      json.candidates[0] &&
      json.candidates[0].content &&
      json.candidates[0].content.parts;

    if (!Array.isArray(outParts)) return null;
    const text = outParts
      .map((p) => (p && typeof p.text === "string" ? p.text : ""))
      .join("")
      .trim();
    return text || null;
  } catch (err) {
    console.error("Gemini error:", err.message);
    return null;
  } finally {
    clearTimeout(timer);
  }
}

async function generateAiBreakingNews(imageBase64) {
  const prompt =
    "Quan sát kỹ nội dung bức ảnh này và viết 1 tiêu đề tin nóng tiếng Việt thật ngắn gọn (từ 4 đến 9 từ), hài hước, dí dỏm kiểu Gen Z, bám sát đúng vật thể hoặc hành động có trong ảnh. " +
    "Viết IN HOA hoàn toàn, không dùng emoji, không ngoặc kép, không viết chữ 'BREAKING NEWS' hay 'TIN NÓNG:' ở đầu. Chỉ trả về duy nhất 1 dòng tiêu đề.";

  const raw = await callGeminiVision({ prompt, imageBase64 });
  if (!raw) return null;

  const cleaned = raw
    .replace(/^["'“”‘’\s]+|["'“”‘’\s]+$/g, "")
    .replace(/^(BREAKING\s*NEWS|TIN\s*NÓNG)\s*[:\-–—]?\s*/i, "")
    .replace(/\s+/g, " ")
    .trim();

  if (!cleaned || cleaned.length > 90) return null;
  return cleaned.toUpperCase();
}

async function generateAiQuotes(imageBase64) {
  const prompt =
    "Quan sát kỹ chủ thể, bối cảnh và tâm trạng của bức ảnh này. Chọn đúng 5 câu trích dẫn, lời bài hát hoặc câu nói nổi tiếng bằng tiếng Việt (ngắn gọn, dễ hiểu, hợp vibe Gen Z và liên quan tinh tế tới nội dung ảnh), mỗi nhóm đúng 1 câu từ 5 nguồn khác nhau: " +
    "pop_music (lời bài hát V-Pop/US-UK nổi tiếng), " +
    "greek_philosophy (triết lý Hy Lạp ngắn gọn, dịch tiếng Việt tự nhiên), " +
    "famous_modern_figures (người nổi tiếng hiện đại), " +
    "film_and_tv (thoại phim hoặc series nổi tiếng), " +
    "athlete (câu nói của vận động viên nổi tiếng). " +
    "Mỗi câu tối đa 18 từ, không thêm dấu ngoặc kép thừa, trả về đúng JSON theo schema.";

  const jsonSchema = {
    type: "OBJECT",
    properties: {
      quotes: {
        type: "ARRAY",
        items: {
          type: "OBJECT",
          properties: {
            category: { type: "STRING", enum: QUOTE_CATEGORIES },
            quote: { type: "STRING" },
            attribution: { type: "STRING" }
          },
          required: ["category", "quote", "attribution"]
        }
      }
    },
    required: ["quotes"]
  };

  const raw = await callGeminiVision({ prompt, imageBase64, jsonSchema });
  if (!raw) return null;

  try {
    const cleanJson = raw.replace(/^```json\s*|\s*```$/gi, "").trim();
    const parsed = JSON.parse(cleanJson);
    const list = parsed && Array.isArray(parsed.quotes) ? parsed.quotes : [];
    const byCat = new Map();

    for (const item of list) {
      if (!item || typeof item !== "object") continue;
      const cat = String(item.category || "").trim();
      const quote = String(item.quote || "").replace(/^["'“”]+|["'“”]+$/g, "").trim();
      const attribution = String(item.attribution || "").trim();
      if (QUOTE_CATEGORIES.includes(cat) && quote && attribution && !byCat.has(cat)) {
        byCat.set(cat, { category: cat, quote, attribution });
      }
    }

    if (byCat.size === 0) return null;

    return QUOTE_CATEGORIES.map((category) => {
      if (byCat.has(category)) return byCat.get(category);
      const fallback = pickRandom(VI_QUOTES_BY_CATEGORY[category]);
      return { category, quote: fallback.quote, attribution: fallback.attribution };
    });
  } catch (err) {
    console.error("Parse AI quotes error:", err.message);
    return null;
  }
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
  res.json({
    status: "ok",
    service: "locket-photobooth",
    frames: getFramesCatalog().length,
    ai_enabled: Boolean(GEMINI_API_KEY),
    ai_model: GEMINI_API_KEY ? GEMINI_MODEL : null
  });
});

app.get("/api/frames", (req, res) => {
  res.json(getFramesCatalog());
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

app.post("/generateCaption", async (req, res) => {
  try {
    const body = req.body || {};
    const data = body.data && typeof body.data === "object" ? body.data : body;
    const promptLower = String(data.prompt || "").toLowerCase();
    const isQuote =
      (data.response_format && data.response_format.name === "quote_caption_options") ||
      (promptLower.includes("quote") && !promptLower.includes("breaking news"));

    if (isQuote) {
      const aiQuotes = await generateAiQuotes(data.image_base64);
      const quotes = aiQuotes || buildFallbackQuotes();
      const quoteJson = JSON.stringify({ quotes });
      return res.json({
        result: {
          status: 200,
          caption: quoteJson,
          text: quoteJson,
          content: quoteJson,
          quotes,
          data: {
            caption: quoteJson,
            text: quoteJson,
            content: quoteJson,
            output: quoteJson,
            response: quoteJson,
            quotes
          }
        }
      });
    }

    const aiHeadline = await generateAiBreakingNews(data.image_base64);
    const headline = "BREAKING NEWS: " + (aiHeadline || pickRandom(VI_BREAKING_NEWS));
    return res.json({
      result: {
        status: 200,
        caption: headline,
        text: headline,
        content: headline,
        data: {
          caption: headline,
          text: headline,
          content: headline,
          output: headline,
          response: headline
        }
      }
    });
  } catch (err) {
    console.error("/generateCaption error:", err.message);
    return res.status(500).json({ result: { status: 500, data: {} } });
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
  console.log(`Locket Photobooth server running on port ${PORT} (AI: ${GEMINI_API_KEY ? GEMINI_MODEL : "fallback"})`);
});
