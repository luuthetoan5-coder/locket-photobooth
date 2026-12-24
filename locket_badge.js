const isResponse = typeof $response !== "undefined";
const STATE_KEY = "locket_badge_state";
const VALUE_KEY = "locket_badge_value";
const DEFAULT_BADGE = "locket_gold";

if (!isResponse) {
  const body = $request.body || "";
  try {
    const payload = JSON.parse(body);
    const data = payload && payload.data ? payload.data : payload;
    const keys = data && typeof data === "object" ? Object.keys(data) : [];
    const badgeKey = keys.find((k) => k.toLowerCase().includes("badge"));

    if (badgeKey) {
      const rawVal = data[badgeKey];
      const turnOn = Boolean(rawVal && rawVal !== "none");
      $persistentStore.write(turnOn ? "on" : "off", STATE_KEY);

      if (turnOn && typeof rawVal === "string" && rawVal.trim()) {
        $persistentStore.write(rawVal.trim(), VALUE_KEY);
      }

      const nonMetaKeys = keys.filter((k) => k !== badgeKey && k !== "analytics");
      if (nonMetaKeys.length === 0) {
        const badgeVal = turnOn
          ? (typeof rawVal === "string" && rawVal.trim()
              ? rawVal.trim()
              : ($persistentStore.read(VALUE_KEY) || DEFAULT_BADGE))
          : null;

        $done({
          response: {
            status: 200,
            headers: { "Content-Type": "application/json; charset=utf-8" },
            body: JSON.stringify({
              result: {
                status: 200,
                data: { [badgeKey]: badgeVal }
              }
            })
          }
        });
      } else {
        delete data[badgeKey];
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
  const badgeVal = $persistentStore.read(VALUE_KEY) || DEFAULT_BADGE;

  if (body) {
    try {
      const obj = JSON.parse(body);
      const target =
        (obj && obj.result && obj.result.data) ||
        (obj && obj.data) ||
        null;

      if (target && typeof target === "object") {
        const bKey = Object.keys(target).find((k) => k.toLowerCase().includes("badge")) || "badge";
        target[bKey] = state === "off" ? null : badgeVal;
        body = JSON.stringify(obj);
      }
    } catch (e) {}
  }

  $done({ body });
}
