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
const GEMINI_MODEL = (process.env.GEMINI_MODEL || "gemini-3.5-flash-lite").trim();
const AI_TIMEOUT_MS = 15000;

const framePngCache = new Map();
const thumbPngCache = new Map();
const resultCache = new Map();
let lastAiStatus = { time: null, mode: null, ok: null, error: null };

const QUOTE_CATEGORIES = [
  "pop_music",
  "greek_philosophy",
  "famous_modern_figures",
  "film_and_tv",
  "athlete"
];

const BREAKING_SYSTEM_INSTRUCTION = [
  "Bạn là biên tập viên chuyên viết dòng chữ chạy đỏ kiểu LNN LIVE trên ứng dụng Locket cho giới trẻ Việt Nam.",
  "Mục tiêu: biến khoảnh khắc đời thường trong ảnh thành một dòng tin ngắn duyên dáng, hơi phóng đại vui vẻ hoặc có chất điện ảnh nhẹ nhàng.",
  "Quy tắc bắt buộc:",
  "- Dùng tiếng Việt tự nhiên, đúng chính tả và dấu thanh 100%, dễ hiểu ngay lần đầu đọc.",
  "- Tuyệt đối KHÔNG tự bịa từ ghép lạ, KHÔNG sai ngữ pháp, KHÔNG dùng tiếng lóng gượng gạo.",
  "- KHÔNG tả ảnh khô khan kiểu 'một người đang ngồi...', 'bức ảnh có hai vận động viên...'. Hãy bắt lấy cảm giác, tình huống, biểu cảm hoặc bầu không khí của ảnh rồi đùa nhẹ hoặc nâng tầm nó lên kiểu phóng viên đưa tin.",
  "- Độ dài khoảng 10 đến 15 từ, viết IN HOA hoàn toàn trên 1 dòng duy nhất.",
  "- Không dùng emoji, không dấu ngoặc kép, không dấu chấm cuối câu, không viết 'BREAKING NEWS' hay 'TIN NÓNG' ở đầu, không lạm dụng dấu hai chấm."
].join("\n");

const QUOTE_SYSTEM_INSTRUCTION = [
  "Bạn là người chọn caption trích dẫn tinh tế cho giới trẻ Việt Nam trên Locket.",
  "Mục tiêu: chọn 5 câu trích dẫn, lời bài hát hoặc câu thoại thật sự hay, dễ đồng cảm, chill, thông minh hoặc hơi hài/châm biếm nhẹ hợp đúng tâm trạng bức ảnh.",
  "Quy tắc bắt buộc:",
  "- Tránh xa các câu đạo lý giáo khoa sáo rỗng, quá nghiêm túc hoặc cổ lỗ sĩ.",
  "- Chỉ dùng câu có thật hoặc bản dịch tiếng Việt quen thuộc, mượt mà; KHÔNG tự bịa lời bài hát sai lệch hay ghép câu lủng củng.",
  "- Mỗi câu ngắn gọn tối đa 15 từ, tự nhiên như người Việt nói chuyện, đúng chính tả.",
  "- Luôn trả về đúng JSON khớp schema gồm đúng 5 mục ứng với 5 category."
].join("\n");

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

async function callGeminiVision({
  mode,
  systemInstruction,
  prompt,
  imageBase64,
  jsonSchema,
  temperature,
  topP
}) {
  if (!GEMINI_API_KEY) {
    lastAiStatus = { time: new Date().toISOString(), mode, ok: false, error: "Thieu GEMINI_API_KEY" };
    return null;
  }
  const parsedImg = parseBase64Image(imageBase64);
  if (!parsedImg) {
    lastAiStatus = { time: new Date().toISOString(), mode, ok: false, error: "Khong co image_base64" };
    return null;
  }

  const parts = [
    { text: prompt },
    { inline_data: { mime_type: parsedImg.mimeType, data: parsedImg.data } }
  ];

  const generationConfig = {
    temperature: typeof temperature === "number" ? temperature : (jsonSchema ? 0.78 : 0.72),
    topP: typeof topP === "number" ? topP : (jsonSchema ? 0.92 : 0.9),
    maxOutputTokens: jsonSchema ? 900 : 180
  };

  if (GEMINI_MODEL.includes("2.5")) {
    generationConfig.thinkingConfig = { thinkingBudget: 0 };
  }

  if (jsonSchema) {
    generationConfig.responseMimeType = "application/json";
    generationConfig.responseSchema = jsonSchema;
  }

  const payload = {
    contents: [{ role: "user", parts }],
    generationConfig
  };

  if (systemInstruction) {
    payload.system_instruction = { parts: [{ text: systemInstruction }] };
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
      body: JSON.stringify(payload),
      signal: controller.signal
    });

    if (!resp.ok) {
      const errText = await resp.text().catch(() => "");
      const msg = `HTTP ${resp.status}: ${errText.slice(0, 180)}`;
      console.error("Gemini", msg);
      lastAiStatus = { time: new Date().toISOString(), mode, ok: false, error: msg };
      return null;
    }

    const json = await resp.json();
    const outParts =
      json &&
      json.candidates &&
      json.candidates[0] &&
      json.candidates[0].content &&
      json.candidates[0].content.parts;

    if (!Array.isArray(outParts)) {
      lastAiStatus = { time: new Date().toISOString(), mode, ok: false, error: "Phan hoi rong tu Gemini" };
      return null;
    }
    const text = outParts
      .map((p) => (p && typeof p.text === "string" ? p.text : ""))
      .join("")
      .trim();
    if (!text) {
      lastAiStatus = { time: new Date().toISOString(), mode, ok: false, error: "Text rong tu Gemini" };
      return null;
    }
    lastAiStatus = { time: new Date().toISOString(), mode, ok: true, error: null };
    return text;
  } catch (err) {
    console.error("Gemini error:", err.message);
    lastAiStatus = { time: new Date().toISOString(), mode, ok: false, error: err.message };
    return null;
  } finally {
    clearTimeout(timer);
  }
}

async function generateAiBreakingNews(imageBase64) {
  const prompt = [
    "Xem kỹ bức ảnh này (vật thể, biểu cảm, ánh sáng, bối cảnh) và viết 1 tiêu đề tin nóng tiếng Việt thật duyên và khớp ảnh.",
    "Học theo NHỊP ĐIỆU và ĐỘ TỰ NHIÊN của các ví dụ sau nhưng KHÔNG chép lại nguyên câu:",
    "- Laptop/bàn học khuya: TRỰC TIẾP HIỆN TRƯỜNG MỘT ĐÊM CÀY CUỐC KHÔNG THẤY NGÀY MAI",
    "- Cà phê/đồ ăn ngon: CHẤN ĐỘNG TOÀN CẦU KHI NGUỒN NĂNG LƯỢNG CHÍNH THỨC CẬP BẾN",
    "- Giường ngủ/gấu bông: PHÓNG VIÊN GHI NHẬN TÍN HIỆU TỪ CHỐI RỜI KHỎI CHIẾC GIƯỜNG ÊM ÁI",
    "- Đường phố/hoàng hôn/góc chill: TRỰC TIẾP HIỆN TRƯỜNG MỘT CHIẾC VIBE ĐIỆN ẢNH KHÔNG CẦN CHỈNH MÀU",
    "- Ảnh thể thao/tranh tài: KHÔNG KHÍ CĂNG NHƯ DÂY ĐÀN KHI HAI ĐỐI THỦ CHÍNH THỨC CHẠM TRÁN",
    "- Ảnh chân dung/gương: XÁC NHẬN NHÂN VẬT CHÍNH VỪA XUẤT HIỆN VỚI THẦN THÁI ĐẦY TỰ TIN",
    "Đa dạng hóa cách mở đầu (TRỰC TIẾP HIỆN TRƯỜNG, PHÓNG VIÊN GHI NHẬN, CHẤN ĐỘNG, BẮT QUẢ TANG, XÁC NHẬN, KHÔNG KHÍ NÓNG DẦN, BẢN TIN ĐẶC BIỆT...).",
    "Chỉ trả về đúng 1 dòng tiêu đề IN HOA duy nhất."
  ].join("\n");

  const raw = await callGeminiVision({
    mode: "breaking_news",
    systemInstruction: BREAKING_SYSTEM_INSTRUCTION,
    prompt,
    imageBase64,
    temperature: 0.72,
    topP: 0.9
  });
  if (!raw) return null;

  const cleaned = raw
    .split(/\r?\n/)[0]
    .replace(/^["'“”‘’\s]+|["'“”‘’\s]+$/g, "")
    .replace(/^BREAKING\s*NEWS\s*[:\-–—]?\s*/i, "")
    .replace(/^TIN\s*NÓNG\s*[:\-–—]?\s*/i, "")
    .replace(/[.!?]+$/g, "")
    .replace(/\s+/g, " ")
    .trim();

  if (!cleaned) return null;
  return cleaned.toUpperCase();
}

async function generateAiQuotes(imageBase64) {
  const prompt = [
    "Quan sát kỹ vibe, ánh sáng, biểu cảm và tình huống trong bức ảnh này.",
    "Chọn đúng 5 câu thật khớp cảm xúc bức ảnh (ưu tiên hài nhẹ, đời thường, có gu mạng xã hội, tránh câu truyền cảm hứng sáo rỗng), mỗi nhóm đúng 1 câu từ 5 nguồn khác nhau:",
    "- pop_music: câu lời bài hát V-Pop hoặc US-UK rất quen tai (nếu tiếng Anh hãy giữ ngắn hoặc dịch thật tự nhiên).",
    "- greek_philosophy: ý tưởng triết học Hy Lạp ngắn gọn, nghe đời và thú vị với người trẻ ngày nay.",
    "- famous_modern_figures: câu nói ngắn, sắc sảo của nhân vật hiện đại nổi tiếng.",
    "- film_and_tv: câu thoại ngắn dễ nhớ từ phim, sitcom hoặc hoạt hình nổi tiếng.",
    "- athlete: câu nói nổi tiếng, tinh thần cạnh tranh hoặc hài hước từ vận động viên.",
    "Trả về đúng JSON theo schema."
  ].join("\n");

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

  const raw = await callGeminiVision({
    mode: "quote",
    systemInstruction: QUOTE_SYSTEM_INSTRUCTION,
    prompt,
    imageBase64,
    jsonSchema,
    temperature: 0.78,
    topP: 0.92
  });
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

    return QUOTE_CATEGORIES.filter((category) => byCat.has(category)).map((category) => byCat.get(category));
  } catch (err) {
    lastAiStatus = { time: new Date().toISOString(), mode: "quote", ok: false, error: `JSON parse: ${err.message}` };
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
    ai_model: GEMINI_API_KEY ? GEMINI_MODEL : null,
    last_ai_status: lastAiStatus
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
      if (!aiQuotes) {
        return res.status(502).json({ result: { status: 502, data: {} } });
      }
      const quoteJson = JSON.stringify({ quotes: aiQuotes });
      return res.json({
        result: {
          status: 200,
          caption: quoteJson,
          text: quoteJson,
          content: quoteJson,
          quotes: aiQuotes,
          data: {
            caption: quoteJson,
            text: quoteJson,
            content: quoteJson,
            output: quoteJson,
            response: quoteJson,
            quotes: aiQuotes
          }
        }
      });
    }

    const aiHeadline = await generateAiBreakingNews(data.image_base64);
    if (!aiHeadline) {
      return res.status(502).json({ result: { status: 502, data: {} } });
    }
    const headline = "BREAKING NEWS: " + aiHeadline;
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
  console.log(`Locket Photobooth server running on port ${PORT} (AI only: ${GEMINI_API_KEY ? GEMINI_MODEL : "missing key"})`);
});
