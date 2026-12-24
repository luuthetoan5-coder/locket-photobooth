const isResponse = typeof $response !== "undefined";
const STATE_KEY = "locket_badge_state";
const VALUE_KEY = "locket_badge_value";

if (!isResponse) {
  const body = $request.body || "";
  try {
    const payload = JSON.parse(body);
    const data = payload && payload.data ? payload.data : payload;

    if (data && Object.prototype.hasOwnProperty.call(data, "badge")) {
      const turnOn = Boolean(data.badge);
      $persistentStore.write(turnOn ? "on" : "off", STATE_KEY);
      if (turnOn && typeof data.badge === "string") {
        $persistentStore.write(data.badge, VALUE_KEY);
      }

      const otherKeys = Object.keys(data).filter((k) => k !== "badge");
      if (otherKeys.length === 0) {
        const badgeVal = turnOn
          ? (typeof data.badge === "string"
              ? data.badge
              : ($persistentStore.read(VALUE_KEY) || "locket_gold_badge"))
          : null;

        $done({
          response: {
            status: 200,
            headers: { "Content-Type": "application/json; charset=utf-8" },
            body: JSON.stringify({
              result: {
                status: 200,
                data: { badge: badgeVal }
              }
            })
          }
        });
      } else {
        delete data.badge;
        $done({ body: JSON.stringify(payload) });
      }
    } else {
      $done({});
    }
  } catch (e) {
    $done({});
  }
} else {
  let body = $response.body || "";
  const state = $persistentStore.read(STATE_KEY);
  const badgeVal = $persistentStore.read(VALUE_KEY) || "locket_gold_badge";

  if (body) {
    try {
      const obj = JSON.parse(body);
      const target =
        (obj && obj.result && obj.result.data) ||
        (obj && obj.data) ||
        null;

      if (target && typeof target === "object") {
        target.badge = state === "off" ? null : badgeVal;
        body = JSON.stringify(obj);
      }
    } catch (e) {}
  }
  $done({ body });
}
