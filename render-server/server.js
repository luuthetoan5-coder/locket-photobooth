"use strict";

const express = require("express");
const sharp = require("sharp");
const crypto = require("crypto");
const fs = require("fs");
const path = require("path");
const { buildFrameSvg } = require("./frameTemplates");

const app = express();
app.set("trust proxy", true);
app.use(express.json({ limit: "25mb" }));

const PORT = process.env.PORT || 3000;
const CANVAS_SIZE = 1080;
const THUMB_SIZE = 240;
const GEMINI_API_KEY = (process.env.GEMINI_API_KEY || "").trim();
const GEMINI_MODEL = (process.env.GEMINI_MODEL || "gemini-3.5-flash-lite").trim();
const NEXTDNS_API_KEY = (process.env.NEXTDNS_API_KEY || "").trim();
const DNS_ADMIN_KEY = (process.env.DNS_ADMIN_KEY || "").trim();
const DEFAULT_NEXTDNS_ID = (process.env.DEFAULT_NEXTDNS_ID || "b5e595").trim();
const AI_TIMEOUT_MS = 15000;
const PB_SESSION_TTL_MS = 3 * 60 * 1000;

const framePngCache = new Map();
const thumbPngCache = new Map();
const resultCache = new Map();
const ipProfileLock = new Map();
const photoboothSessions = new Map();
let lastAiStatus = { time: null, mode: null, ok: null, error: null };
let lastPhotoboothStatus = {
  time: null,
  endpoint: null,
  frameId: null,
  step: null,
  photosCount: 0,
  ok: null,
  keys: [],
  preview: null,
  error: null
};

const DNS_BLOCK_DOMAINS = [
  "revenuecat.com",
  "rc-backup.com",
  "firebaseremoteconfig.googleapis.com",
  "firebaseremoteconfigrealtime.googleapis.com"
];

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

function escapeXml(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function getClientIp(req) {
  const xff = req.headers["x-forwarded-for"];
  if (typeof xff === "string" && xff.trim()) {
    return xff.split(",")[0].trim();
  }
  return String(req.ip || req.socket.remoteAddress || "unknown").replace(/^::ffff:/, "");
}

function getIpTag(ip) {
  return "SESSION_" + crypto.createHash("sha256").update(ip).digest("hex").slice(0, 10).toUpperCase();
}

function getLocketUserKey(req, data) {
  const auth = String(req.headers.authorization || "").trim();
  const token = auth.replace(/^Bearer\s+/i, "").trim();
  if (token && token.split(".").length === 3) {
    try {
      const payloadB64 = token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
      const parsed = JSON.parse(Buffer.from(payloadB64, "base64").toString("utf8"));
      const uid = parsed.user_id || parsed.sub || parsed.uid;
      if (uid) return `uid:${uid}`;
    } catch (_) {}
  }
  if (data && (data.user_id || data.uid)) {
    return `uid:${data.user_id || data.uid}`;
  }
  if (token) {
    return "tok:" + crypto.createHash("sha256").update(token).digest("hex").slice(0, 16);
  }
  return "ip:" + getClientIp(req);
}

function buildPendingSlotSvg(width, height, slotNumber, isNext) {
  const w = Math.max(1, Math.round(width));
  const h = Math.max(1, Math.round(height));
  const minSide = Math.min(w, h);
  const numSize = Math.max(28, Math.round(minSide * 0.24));
  const subSize = Math.max(16, Math.round(minSide * 0.085));
  const numY = isNext ? Math.round(h * 0.46) : Math.round(h * 0.52);
  const subY = Math.round(numY + numSize * 0.72);

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
  <rect width="${w}" height="${h}" fill="#f3f4f6" />
  <text x="50%" y="${numY}" text-anchor="middle" dominant-baseline="middle"
        font-family="DejaVu Sans, Noto Sans, Arial, sans-serif" font-weight="700"
        font-size="${numSize}" fill="#9ca3af">${slotNumber}</text>
  ${isNext ? `<text x="50%" y="${subY}" text-anchor="middle" dominant-baseline="middle"
        font-family="DejaVu Sans, Noto Sans, Arial, sans-serif" font-weight="600"
        font-size="${subSize}" fill="#6b7280">Chụp tiếp</text>` : ""}
</svg>`;
}

function cleanupExpiredPhotoboothSessions(now) {
  for (const [key, sess] of photoboothSessions.entries()) {
    if (!sess || now - sess.updatedAt > PB_SESSION_TTL_MS) {
      photoboothSessions.delete(key);
    }
  }
}

function buildFullDnsMobileConfig({ profileId, displayName }) {
  const safeId = /^[a-zA-Z0-9]{4,16}$/.test(profileId) ? profileId : DEFAULT_NEXTDNS_ID;
  const cleanName = String(displayName || "").trim().slice(0, 40);
  const label = cleanName ? `Locket Gold DNS - ${cleanName}` : `Locket Gold DNS (${safeId})`;
  const xmlLabel = escapeXml(label);
  const uuid1 = crypto.randomUUID().toUpperCase();
  const uuid2 = crypto.randomUUID().toUpperCase();

  return `<?xml version="1.0" encoding="UTF-8"?>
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
        <key>ServerAddresses</key>
        <array>
          <string>45.90.28.0</string>
          <string>45.90.30.0</string>
          <string>2a07:a8c0::</string>
          <string>2a07:a8c1::</string>
        </array>
        <key>ServerURL</key>
        <string>https://dns.nextdns.io/${safeId}</string>
      </dict>
      <key>PayloadDescription</key>
      <string>Full DNS NextDNS chống thu hồi Locket Gold và giữ cấu hình ổn định trên Wi-Fi/4G.</string>
      <key>PayloadDisplayName</key>
      <string>${xmlLabel}</string>
      <key>PayloadIdentifier</key>
      <string>com.luuthetoan.locket.dns.${safeId}</string>
      <key>PayloadType</key>
      <string>com.apple.dnsSettings.managed</string>
      <key>PayloadUUID</key>
      <string>${uuid2}</string>
      <key>PayloadVersion</key>
      <integer>1</integer>
      <key>ProhibitDisablement</key>
      <false/>
    </dict>
  </array>
  <key>PayloadDescription</key>
  <string>Hồ sơ Full DNS cá nhân (Profile ID: ${safeId}) chống thu hồi Locket Gold.</string>
  <key>PayloadDisplayName</key>
  <string>${xmlLabel}</string>
  <key>PayloadIdentifier</key>
  <string>com.luuthetoan.locket.profile.${safeId}</string>
  <key>PayloadOrganization</key>
  <string>Locket DNS Console</string>
  <key>PayloadRemovalDisallowed</key>
  <false/>
  <key>PayloadType</key>
  <string>Configuration</string>
  <key>PayloadUUID</key>
  <string>${uuid1}</string>
  <key>PayloadVersion</key>
  <integer>1</integer>
</dict>
</plist>`;
}

async function createNextDnsProfile(displayName) {
  if (!NEXTDNS_API_KEY) {
    throw new Error("Server chưa cấu hình biến môi trường NEXTDNS_API_KEY trên Render.");
  }

  const headers = {
    "Content-Type": "application/json",
    "X-Api-Key": NEXTDNS_API_KEY
  };

  const createResp = await fetch("https://api.nextdns.io/profiles", {
    method: "POST",
    headers,
    body: JSON.stringify({
      name: `Locket - ${displayName}`
    })
  });

  if (!createResp.ok) {
    const errBody = await createResp.text().catch(() => "");
    throw new Error(`NextDNS từ chối tạo hồ sơ (HTTP ${createResp.status}): ${errBody.slice(0, 160)}`);
  }

  const created = await createResp.json();
  const profileId = created && created.data && created.data.id;
  if (!profileId) {
    throw new Error("Không nhận được Profile ID từ NextDNS API.");
  }

  let blockedCount = 0;
  for (const domain of DNS_BLOCK_DOMAINS) {
    const denyResp = await fetch(`https://api.nextdns.io/profiles/${encodeURIComponent(profileId)}/denylist`, {
      method: "POST",
      headers,
      body: JSON.stringify({ id: domain, active: true })
    });
    if (denyResp.ok) {
      blockedCount += 1;
    }
  }

  if (blockedCount < DNS_BLOCK_DOMAINS.length) {
    throw new Error(`Chỉ chặn được ${blockedCount}/${DNS_BLOCK_DOMAINS.length} tên miền trên hồ sơ ${profileId}.`);
  }

  await fetch(`https://api.nextdns.io/profiles/${encodeURIComponent(profileId)}/settings/logs`, {
    method: "PATCH",
    headers,
    body: JSON.stringify({ enabled: false })
  }).catch(() => {});

  return {
    profileId,
    displayName,
    blockedCount,
    totalDomains: DNS_BLOCK_DOMAINS.length
  };
}

function buildDnsConsoleHtml(ipTag, existingRecord) {
  const existingJson = JSON.stringify(existingRecord || null).replace(/</g, "\\u003c");
  return `<!DOCTYPE html>
<html lang="vi">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>NextDNS // Locket DNS Console</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      min-height: 100vh;
      background: radial-gradient(circle at top, #052e16 0%, #020b06 60%, #000000 100%);
      color: #d1fae5;
      font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
      display: flex;
      justify-content: center;
      align-items: center;
      padding: 20px 14px;
    }
    .panel {
      width: 100%;
      max-width: 680px;
      background: rgba(3, 18, 10, 0.92);
      border: 1px solid #16a34a;
      border-radius: 14px;
      padding: 24px;
      box-shadow: 0 0 32px rgba(22, 163, 74, 0.22);
    }
    .cmd { font-size: 12px; color: #4ade80; opacity: 0.85; margin-bottom: 10px; }
    h1 { font-size: 20px; color: #22c55e; letter-spacing: 0.5px; margin-bottom: 6px; }
    .sub { font-size: 13px; color: #86efac; margin-bottom: 18px; line-height: 1.5; }
    .box {
      border: 1px solid rgba(34, 197, 94, 0.45);
      background: rgba(6, 36, 18, 0.65);
      border-radius: 10px;
      padding: 12px 14px;
      margin-bottom: 16px;
      font-size: 13px;
      line-height: 1.55;
    }
    .box.dashed { border-style: dashed; }
    .row { display: flex; flex-wrap: wrap; gap: 10px; justify-content: space-between; align-items: center; }
    .badge {
      display: inline-block;
      padding: 3px 9px;
      border-radius: 6px;
      border: 1px solid #22c55e;
      background: rgba(22, 163, 74, 0.18);
      color: #4ade80;
      font-size: 12px;
      font-weight: 700;
    }
    .modes { display: flex; gap: 18px; flex-wrap: wrap; margin-bottom: 16px; font-size: 13px; }
    .modes label { display: flex; align-items: center; gap: 7px; cursor: pointer; color: #bbf7d0; }
    .modes input { accent-color: #22c55e; width: 16px; height: 16px; }
    .field-label { display: block; font-size: 12px; color: #4ade80; margin-bottom: 7px; font-weight: 700; }
    input[type="text"], input[type="password"] {
      width: 100%;
      padding: 12px 14px;
      border-radius: 9px;
      border: 1px solid #16a34a;
      background: #021208;
      color: #ecfdf5;
      font-family: inherit;
      font-size: 14px;
      margin-bottom: 14px;
      outline: none;
    }
    input:focus { border-color: #4ade80; box-shadow: 0 0 0 2px rgba(74, 222, 128, 0.25); }
    button, .dl-btn {
      display: inline-block;
      width: 100%;
      text-align: center;
      text-decoration: none;
      padding: 13px 16px;
      border-radius: 9px;
      border: 1px solid #22c55e;
      background: #064e27;
      color: #ecfdf5;
      font-family: inherit;
      font-size: 14px;
      font-weight: 700;
      cursor: pointer;
      transition: background 0.15s;
    }
    button:hover, .dl-btn:hover { background: #15803d; }
    button:disabled { opacity: 0.55; cursor: not-allowed; }
    .dl-btn { background: #16a34a; color: #021208; margin-top: 12px; }
    .dl-btn:hover { background: #4ade80; }
    .status { margin-top: 16px; display: none; }
    .status.show { display: block; }
    .err { border-color: #ef4444; background: rgba(69, 10, 10, 0.75); color: #fecaca; }
    .hint { font-size: 12px; color: #86efac; margin-top: 10px; line-height: 1.6; }
    .hidden { display: none; }
  </style>
</head>
<body>
  <div class="panel">
    <div class="cmd">ROOT@LOCKET-DNS:~# ./nextdns_profile_console --full-dns --no-logs</div>
    <h1>NEXTDNS // LOCKET FULL-DNS CONSOLE</h1>
    <div class="sub">Khởi tạo hồ sơ Full DNS NextDNS riêng biệt, tự động bật chặn 4/4 tên miền chống thu hồi Gold và tắt lưu nhật ký truy cập.</div>

    <div class="modes">
      <label><input type="radio" name="mode" value="guest" checked /> Chế độ Khách (1 lần / IP)</label>
      <label><input type="radio" name="mode" value="admin" /> Chế độ Quản trị (Admin)</label>
    </div>

    <div class="box row">
      <div>TRẠNG THÁI: <span class="badge" id="modeBadge">GUEST MODE (1 LẦN / IP)</span></div>
      <div>IP XÁC THỰC: <strong style="color:#4ade80">${ipTag}</strong></div>
    </div>

    <div class="box dashed" id="ipNotice">
      Nhập tên Locket hoặc tên của bạn bên dưới để tạo hồ sơ Full DNS riêng (mỗi IP mặc định cấp 1 hồ sơ duy nhất).
    </div>

    <div id="adminWrap" class="hidden">
      <label class="field-label" for="adminKey">MÃ QUẢN TRỊ (DNS_ADMIN_KEY):</label>
      <input type="password" id="adminKey" placeholder="Nhập mã quản trị để tạo không giới hạn..." />
    </div>

    <label class="field-label" for="nameInput">NHẬP TÊN LOCKET CỦA BẠN:</label>
    <input type="text" id="nameInput" maxlength="40" placeholder="VD: Minh Anh, Văn Trường..." />

    <button id="createBtn" type="button">KHỞI TẠO HỒ SƠ FULL DNS &amp; TẠO LINK CÀI ĐẶT</button>

    <div id="resultBox" class="box status"></div>
  </div>

  <script>
    var existingRecord = ${existingJson};
    var modeRadios = document.querySelectorAll('input[name="mode"]');
    var adminWrap = document.getElementById('adminWrap');
    var modeBadge = document.getElementById('modeBadge');
    var ipNotice = document.getElementById('ipNotice');
    var nameInput = document.getElementById('nameInput');
    var adminKeyInput = document.getElementById('adminKey');
    var createBtn = document.getElementById('createBtn');
    var resultBox = document.getElementById('resultBox');

    function getSelectedMode() {
      for (var i = 0; i < modeRadios.length; i++) {
        if (modeRadios[i].checked) return modeRadios[i].value;
      }
      return 'guest';
    }

    function escapeHtml(s) {
      return String(s || '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
    }

    function renderResult(data) {
      resultBox.className = 'box status show';
      var reusedNote = data.reused
        ? '<div style="color:#fde047;margin-bottom:8px;">IP này đã tạo hồ sơ trước đó — đang hiển thị lại hồ sơ đã cấp:</div>'
        : '<div style="color:#4ade80;margin-bottom:8px;">Khởi tạo thành công hồ sơ Full DNS riêng!</div>';
      resultBox.innerHTML =
        reusedNote +
        '<div><strong>Tên hồ sơ:</strong> Locket - ' + escapeHtml(data.displayName) + '</div>' +
        '<div><strong>Profile ID:</strong> <code>' + escapeHtml(data.profileId) + '</code></div>' +
        '<div><strong>Trạng thái chặn:</strong> ' + data.blockedCount + '/' + data.totalDomains + ' tên miền chuẩn (Đã tắt Logs)</div>' +
        '<a class="dl-btn" href="' + escapeHtml(data.downloadUrl) + '">TẢI &amp; CÀI HỒ SƠ FULL DNS (MỞ BẰNG SAFARI)</a>' +
        '<div class="hint">' +
        '<strong>Hướng dẫn cài trên iPhone:</strong><br/>' +
        '1. Đảm bảo đã kích Gold xong bằng Shadowrocket và vuốt tắt hẳn Locket.<br/>' +
        '2. Bấm nút màu xanh trên bằng <strong>Safari</strong> &rarr; chọn <strong>Cho phép</strong>.<br/>' +
        '3. Vào <strong>Cài đặt &rarr; Đã tải về hồ sơ &rarr; Cài đặt</strong>.<br/>' +
        '4. Vào <strong>Cài đặt &rarr; Cài đặt chung &rarr; VPN &amp; Quản lý thiết bị &rarr; DNS</strong> &rarr; tích chọn hồ sơ vừa cài rồi mới tắt Shadowrocket.' +
        '</div>';
    }

    function updateModeUi() {
      var mode = getSelectedMode();
      if (mode === 'admin') {
        adminWrap.classList.remove('hidden');
        modeBadge.textContent = 'ADMIN MODE (KHÔNG GIỚI HẠN)';
        ipNotice.textContent = 'Chế độ quản trị bỏ qua khóa IP, cho phép tạo nhiều hồ sơ liên tiếp cho bạn bè.';
      } else {
        adminWrap.classList.add('hidden');
        modeBadge.textContent = 'GUEST MODE (1 LẦN / IP)';
        ipNotice.textContent = existingRecord
          ? 'IP này đã nhận 1 hồ sơ (ID: ' + existingRecord.profileId + '). Bạn có thể tải lại hồ sơ bên dưới.'
          : 'Nhập tên Locket hoặc tên của bạn bên dưới để tạo hồ sơ Full DNS riêng (mỗi IP mặc định cấp 1 hồ sơ duy nhất).';
      }
    }

    for (var i = 0; i < modeRadios.length; i++) {
      modeRadios[i].addEventListener('change', updateModeUi);
    }

    if (existingRecord) {
      updateModeUi();
      renderResult(existingRecord);
    }

    createBtn.addEventListener('click', function () {
      var mode = getSelectedMode();
      var name = nameInput.value.trim();
      var adminKey = adminKeyInput.value.trim();

      if (!name) {
        resultBox.className = 'box status show err';
        resultBox.textContent = 'Vui lòng nhập tên Locket của bạn trước khi tạo.';
        return;
      }

      createBtn.disabled = true;
      createBtn.textContent = 'ĐANG GỌI API NEXTDNS & NẠP DANH SÁCH CHẶN...';
      resultBox.className = 'box status';

      fetch('/api/dns/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: name, mode: mode, adminKey: adminKey })
      })
        .then(function (r) { return r.json().then(function (d) { return { ok: r.ok, data: d }; }); })
        .then(function (res) {
          if (!res.ok || !res.data.ok) {
            resultBox.className = 'box status show err';
            resultBox.textContent = (res.data && res.data.error) || 'Không thể tạo hồ sơ NextDNS.';
            return;
          }
          if (mode !== 'admin') {
            existingRecord = res.data;
            updateModeUi();
          }
          renderResult(res.data);
        })
        .catch(function (err) {
          resultBox.className = 'box status show err';
          resultBox.textContent = 'Lỗi kết nối server: ' + err.message;
        })
        .finally(function () {
          createBtn.disabled = false;
          createBtn.textContent = 'KHỞI TẠO HỒ SƠ FULL DNS & TẠO LINK CÀI ĐẶT';
        });
    });
  </script>
</body>
</html>`;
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

function findCustomFrameInPayload(data) {
  const catalog = getFramesCatalog();
  const byId = new Map();
  for (const cat of catalog) {
    for (const item of cat.items || []) {
      if (item && item.id) byId.set(String(item.id).toLowerCase(), item);
    }
  }

  const candidateKeys = [
    "filter_id", "filterId", "frame_id", "frameId",
    "template_id", "templateId", "preset_id", "presetId",
    "filter", "frame", "style", "id", "prompt"
  ];
  const candidates = [];
  for (const k of candidateKeys) {
    const v = data[k];
    if (typeof v === "string" && v.trim()) {
      candidates.push(v.trim());
    } else if (v && typeof v === "object") {
      for (const sub of ["id", "filter_id", "frame_id", "name", "key"]) {
        if (typeof v[sub] === "string" && v[sub].trim()) candidates.push(v[sub].trim());
      }
    }
  }
  for (const v of Object.values(data)) {
    if (typeof v === "string" && v.length > 0 && v.length <= 80 && !/^https?:\/\//i.test(v)) {
      candidates.push(v.trim());
    }
  }

  for (const raw of candidates) {
    const norm = raw.toLowerCase();
    if (byId.has(norm)) return byId.get(norm);
    const stripped = norm.replace(/^(pb_|photobooth_|frame_|filter_|custom_)/, "");
    if (byId.has(stripped)) return byId.get(stripped);
  }

  const sortedIds = [...byId.keys()].sort((a, b) => b.length - a.length);
  for (const raw of candidates) {
    const norm = raw.toLowerCase();
    for (const id of sortedIds) {
      if (norm.includes(id)) return byId.get(id);
    }
  }
  return null;
}

async function extractPhotoBuffersFromPayload(data, authHeader) {
  const urls = [];
  const seenUrls = new Set();
  const b64List = [];

  function collect(val) {
    if (!val) return;
    if (typeof val === "string") {
      const s = val.trim();
      if (/^https?:\/\//i.test(s)) {
        if (!seenUrls.has(s)) {
          seenUrls.add(s);
          urls.push(s);
        }
      } else if (/^data:image\//i.test(s) || (s.length > 500 && /^[A-Za-z0-9+/=\r\n]+$/.test(s.slice(0, 200)))) {
        b64List.push(s);
      }
      return;
    }
    if (Array.isArray(val)) {
      for (const item of val) collect(item);
      return;
    }
    if (typeof val === "object") {
      for (const k of ["url", "image_url", "imageUrl", "photo_url", "photoUrl", "download_url", "src", "base64", "image_base64", "data"]) {
        if (val[k]) collect(val[k]);
      }
    }
  }

  const primaryKeys = [
    "photos", "images", "image_urls", "imageUrls", "photo_urls", "photoUrls",
    "media_urls", "mediaUrls", "input_images", "inputImages", "source_images",
    "image_url", "imageUrl", "photo_url", "photoUrl", "original_image_url",
    "source_image_url", "image_base64", "imageBase64", "image", "photo"
  ];
  for (const k of primaryKeys) {
    if (data[k]) collect(data[k]);
  }
  if (urls.length === 0 && b64List.length === 0 && data.thumbnail_url) {
    collect(data.thumbnail_url);
  }

  const buffers = [];
  for (const u of urls) {
    let r = await fetch(u);
    if ((r.status === 401 || r.status === 403) && authHeader) {
      r = await fetch(u, { headers: { Authorization: authHeader } });
    }
    if (!r.ok) throw new Error(`Khong tai duoc anh nguon (HTTP ${r.status})`);
    buffers.push(Buffer.from(await r.arrayBuffer()));
  }
  for (const raw of b64List) {
    const clean = raw.replace(/^data:image\/[a-zA-Z0-9.+-]+;base64,/, "").replace(/\s+/g, "");
    buffers.push(Buffer.from(clean, "base64"));
  }
  return buffers;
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
    nextdns_api_enabled: Boolean(NEXTDNS_API_KEY),
    dns_console_url: "/dns",
    last_ai_status: lastAiStatus,
    last_photobooth_status: lastPhotoboothStatus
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
  const body = req.body || {};
  const keys = Object.keys(body);
  try {
    const { frameId = "noel_doodle", photos = [] } = body;
    if (!Array.isArray(photos) || photos.length === 0) {
      lastPhotoboothStatus = {
        time: new Date().toISOString(),
        endpoint: "/compose",
        frameId,
        step: null,
        photosCount: 0,
        ok: false,
        keys,
        preview: null,
        error: "Thieu anh dau vao"
      };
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

    lastPhotoboothStatus = {
      time: new Date().toISOString(),
      endpoint: "/compose",
      frameId,
      step: `${photos.length}/${slots.length}`,
      photosCount: photos.length,
      ok: true,
      keys,
      preview: null,
      error: null
    };

    res.json({ ok: true, id, url: `https://locket-photobooth.onrender.com/pb-result/${id}` });
  } catch (err) {
    lastPhotoboothStatus = {
      time: new Date().toISOString(),
      endpoint: "/compose",
      frameId: body.frameId || null,
      step: null,
      photosCount: Array.isArray(body.photos) ? body.photos.length : 0,
      ok: false,
      keys,
      preview: null,
      error: err.message
    };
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

app.post("/generateFilteredImage", async (req, res) => {
  const body = req.body || {};
  const data = body.data && typeof body.data === "object" ? body.data : body;
  const keys = Object.keys(data);
  const preview = {};
  for (const [k, v] of Object.entries(data)) {
    if (typeof v === "string") {
      preview[k] = v.length > 100 ? `${v.slice(0, 70)}...(${v.length})` : v;
    } else if (Array.isArray(v)) {
      preview[k] = `Array(${v.length})`;
    } else if (v && typeof v === "object") {
      preview[k] = Object.keys(v).slice(0, 8);
    } else {
      preview[k] = v;
    }
  }

  try {
    const frameItem = findCustomFrameInPayload(data);
    if (!frameItem) {
      lastPhotoboothStatus = {
        time: new Date().toISOString(),
        endpoint: "/generateFilteredImage",
        frameId: null,
        step: null,
        photosCount: 0,
        ok: false,
        keys,
        preview,
        error: "Khong khop frameId trong frames.json (chuyen tiep Locket goc)"
      };
      const forwardHeaders = { "Content-Type": "application/json" };
      if (req.headers.authorization) forwardHeaders["Authorization"] = req.headers.authorization;
      const upstream = await fetch("https://api.locketcamera.com/generateFilteredImage", {
        method: "POST",
        headers: forwardHeaders,
        body: JSON.stringify(body)
      });
      const text = await upstream.text();
      res.status(upstream.status);
      res.set("Content-Type", upstream.headers.get("content-type") || "application/json");
      return res.send(text);
    }

    const decoded = await extractPhotoBuffersFromPayload(data, req.headers.authorization);
    if (decoded.length === 0) {
      lastPhotoboothStatus = {
        time: new Date().toISOString(),
        endpoint: "/generateFilteredImage",
        frameId: frameItem.id,
        step: null,
        photosCount: 0,
        ok: false,
        keys,
        preview,
        error: "Khong tim thay URL hoac base64 anh dau vao"
      };
      return res.status(400).json({ result: { status: 400, data: {} } });
    }

    const slots = frameItem.slots || [{ x: 0, y: 0, w: 1, h: 1 }];
    const totalSlots = slots.length;
    const now = Date.now();
    cleanupExpiredPhotoboothSessions(now);
    const userKey = getLocketUserKey(req, data);

    let photosToUse = [];
    if (totalSlots <= 1 || decoded.length >= totalSlots) {
      photosToUse = decoded.slice(0, totalSlots);
      photoboothSessions.delete(userKey);
    } else {
      const compactPhoto = await sharp(decoded[0])
        .rotate()
        .resize(CANVAS_SIZE, CANVAS_SIZE, { fit: "inside", withoutEnlargement: true })
        .jpeg({ quality: 88 })
        .toBuffer();
      const photoHash = crypto.createHash("md5").update(compactPhoto).digest("hex");
      const existing = photoboothSessions.get(userKey);

      if (
        existing &&
        existing.frameId === frameItem.id &&
        now - existing.updatedAt <= PB_SESSION_TTL_MS &&
        existing.photos.length < totalSlots
      ) {
        if (existing.lastHash === photoHash && now - existing.updatedAt < 10000) {
          photosToUse = existing.photos;
        } else {
          photosToUse = [...existing.photos, compactPhoto];
        }
      } else {
        photosToUse = [compactPhoto];
      }

      if (photosToUse.length >= totalSlots) {
        photoboothSessions.delete(userKey);
      } else {
        photoboothSessions.set(userKey, {
          frameId: frameItem.id,
          photos: photosToUse,
          lastHash: photoHash,
          updatedAt: now
        });
        if (photoboothSessions.size > 60) {
          photoboothSessions.delete(photoboothSessions.keys().next().value);
        }
      }
    }

    const composites = [];
    for (let i = 0; i < totalSlots; i++) {
      const s = slots[i];
      const slotW = Math.max(1, Math.round(s.w * CANVAS_SIZE));
      const slotH = Math.max(1, Math.round(s.h * CANVAS_SIZE));
      const left = Math.round(s.x * CANVAS_SIZE);
      const top = Math.round(s.y * CANVAS_SIZE);

      if (i < photosToUse.length) {
        const buf = await sharp(photosToUse[i])
          .rotate()
          .resize(slotW, slotH, { fit: "cover" })
          .png()
          .toBuffer();
        composites.push({ input: buf, left, top });
      } else {
        const placeholderSvg = buildPendingSlotSvg(slotW, slotH, i + 1, i === photosToUse.length);
        const placeholderBuf = await sharp(Buffer.from(placeholderSvg)).png().toBuffer();
        composites.push({ input: placeholderBuf, left, top });
      }
    }

    if (!frameItem.frameless) {
      const overlay = await renderFramePng(frameItem.id, slots, false);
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

    const mediaUrl = `https://api.locketcamera.com/media/pb-result/${id}`;
    lastPhotoboothStatus = {
      time: new Date().toISOString(),
      endpoint: "/generateFilteredImage",
      frameId: frameItem.id,
      step: `${photosToUse.length}/${totalSlots}`,
      photosCount: photosToUse.length,
      ok: true,
      keys,
      preview,
      error: null
    };

    return res.json({
      result: {
        status: 200,
        url: mediaUrl,
        image_url: mediaUrl,
        filtered_image_url: mediaUrl,
        output_url: mediaUrl,
        data: {
          url: mediaUrl,
          image_url: mediaUrl,
          filtered_image_url: mediaUrl,
          output_url: mediaUrl,
          result_url: mediaUrl,
          media_url: mediaUrl
        }
      }
    });
  } catch (err) {
    lastPhotoboothStatus = {
      time: new Date().toISOString(),
      endpoint: "/generateFilteredImage",
      frameId: null,
      step: null,
      photosCount: 0,
      ok: false,
      keys,
      preview,
      error: err.message
    };
    return res.status(500).json({ result: { status: 500, data: {} } });
  }
});

app.post("/createFilter", (req, res) => {
  const body = req.body || {};
  const data = body.data && typeof body.data === "object" ? body.data : body;
  lastPhotoboothStatus = {
    time: new Date().toISOString(),
    endpoint: "/createFilter",
    frameId: data.filter_id || data.frameId || null,
    step: null,
    photosCount: 0,
    ok: false,
    keys: Object.keys(data),
    preview: null,
    error: "Route /createFilter dang tra ve data rong"
  };
  res.json({ result: { status: 200, data: {} } });
});

app.get("/dns", (req, res) => {
  const ip = getClientIp(req);
  const ipTag = getIpTag(ip);
  const existing = ipProfileLock.get(ip) || null;
  res.set("Content-Type", "text/html; charset=utf-8");
  res.send(buildDnsConsoleHtml(ipTag, existing));
});

app.post("/api/dns/create", async (req, res) => {
  try {
    const body = req.body || {};
    const rawName = String(body.name || "").replace(/[\r\n\t]+/g, " ").trim().slice(0, 40);
    const mode = body.mode === "admin" ? "admin" : "guest";
    const adminKey = String(body.adminKey || "").trim();

    if (!rawName) {
      return res.status(400).json({ ok: false, error: "Tên Locket không được để trống." });
    }

    if (mode === "admin") {
      if (!DNS_ADMIN_KEY || adminKey !== DNS_ADMIN_KEY) {
        return res.status(403).json({ ok: false, error: "Sai mã quản trị (DNS_ADMIN_KEY)." });
      }
    }

    const ip = getClientIp(req);
    if (mode === "guest" && ipProfileLock.has(ip)) {
      const existing = ipProfileLock.get(ip);
      return res.json({ ok: true, reused: true, ...existing });
    }

    const created = await createNextDnsProfile(rawName);
    const downloadUrl = `/dns.mobileconfig?id=${encodeURIComponent(created.profileId)}&name=${encodeURIComponent(created.displayName)}`;
    const record = { ...created, downloadUrl };

    if (mode === "guest") {
      ipProfileLock.set(ip, record);
    }

    return res.json({ ok: true, reused: false, ...record });
  } catch (err) {
    console.error("/api/dns/create error:", err.message);
    return res.status(500).json({ ok: false, error: err.message });
  }
});

app.get("/dns.mobileconfig", (req, res) => {
  const profileId = String(req.query.id || DEFAULT_NEXTDNS_ID).trim();
  const displayName = String(req.query.name || "").trim();
  const safeFileId = /^[a-zA-Z0-9]{4,16}$/.test(profileId) ? profileId : DEFAULT_NEXTDNS_ID;
  const xml = buildFullDnsMobileConfig({ profileId: safeFileId, displayName });

  res.set("Content-Type", "application/x-apple-aspen-config");
  res.set("Content-Disposition", `attachment; filename="Locket_DNS_${safeFileId}.mobileconfig"`);
  res.send(xml);
});

app.listen(PORT, () => {
  console.log(`Locket Photobooth server running on port ${PORT} (AI: ${GEMINI_API_KEY ? GEMINI_MODEL : "off"}, NextDNS API: ${NEXTDNS_API_KEY ? "on" : "off"})`);
});
