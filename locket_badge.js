const RENDER_DEBUG = "https://locket-photobooth.onrender.com/debug-cfg";
const isResponse = typeof $response !== "undefined";
const STATE_KEY = "locket_badge_state";
const VALUE_KEY = "locket_badge_value";

if (!isResponse) {
  const body = $request.body || "";
  try {
    const payload = JSON.parse(body);
    const data = payload && payload.data ? payload.data : payload;
    const keys = data && typeof data === "object" ? Object.keys(data) : [];
    const badgeKey = keys.find((k) => k.toLowerCase().includes("badge"));

    if (badgeKey) {
      const turnOn = Boolean(data[badgeKey]);
      $persistentStore.write(turnOn ? "on" : "off", STATE_KEY);
      if (turnOn && typeof data[badgeKey] === "string") {
        $persistentStore.write(data[badgeKey], VALUE_KEY);
      }

      const doneResp = () => {
        if (keys.length === 1) {
          const val = turnOn
            ? (typeof data[badgeKey] === "string"
                ? data[badgeKey]
                : ($persistentStore.read(VALUE_KEY) || "locket_gold_badge"))
            : null;
          $done({
            response: {
              status: 200,
              headers: { "Content-Type": "application/json; charset=utf-8" },
              body: JSON.stringify({
                result: { status: 200, data: { [badgeKey]: val } }
              })
            }
          });
        } else {
          delete data[badgeKey];
          $done({ body: JSON.stringify(payload) });
        }
      };

      try {
        $httpClient.post(
          {
            url: RENDER_DEBUG,
            timeout: 3,
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              type: "badge_req",
              keys,
              badgeKey,
              badgeVal: data[badgeKey]
            })
          },
          () => doneResp()
        );
      } catch (e) {
        doneResp();
      }
    } else {
      try {
        $httpClient.post(
          {
            url: RENDER_DEBUG,
            timeout: 3,
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ type: "profile_req_no_badge", keys })
          },
          () => $done({})
        );
      } catch (e) {
        $done({});
      }
    }
  } catch (e) {
    $done({});
  }
} else {
  let body = $response.body || "";
  const state = $persistentStore.read(STATE_KEY);
  const badgeVal = $persistentStore.read(VALUE_KEY) || "locket_gold_badge";
  let resInfo = null;

  try {
    const obj = JSON.parse(body);
    const target = (obj && obj.result && obj.result.data) || (obj && obj.data) || null;
    if (target && typeof target === "object") {
      const bKey = Object.keys(target).find((k) => k.toLowerCase().includes("badge")) || "badge";
      const oldVal = target[bKey];
      target[bKey] = state === "off" ? null : badgeVal;
      resInfo = { type: "fetchUserV2", badgeKey: bKey, oldVal, newVal: target[bKey] };
      body = JSON.stringify(obj);
    }
  } catch (e) {}

  if (resInfo) {
    try {
      $httpClient.post(
        {
          url: RENDER_DEBUG,
          timeout: 3,
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(resInfo)
        },
        () => $done({ body })
      );
    } catch (e) {
      $done({ body });
    }
  } else {
    $done({ body });
  }
}
