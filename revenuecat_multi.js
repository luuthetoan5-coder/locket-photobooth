const isResponse = typeof $response !== "undefined";

if (!isResponse) {
  const headers = Object.assign({}, $request.headers);
  for (const key of Object.keys(headers)) {
    const lk = key.toLowerCase();
    if (
      lk === "x-revenuecat-etag" ||
      lk === "if-none-match" ||
      lk === "if-modified-since"
    ) {
      delete headers[key];
    }
  }
  $done({ headers });
} else {
  const ua = $request.headers["User-Agent"] || $request.headers["user-agent"] || "";
  let body = $response.body;

  if (body && ua.toLowerCase().includes("locket")) {
    try {
      const obj = JSON.parse(body);
      const productId = "com.locket02.premium.yearly";

      if (obj && obj.subscriber) {
        obj.subscriber.subscriptions = obj.subscriber.subscriptions || {};
        obj.subscriber.entitlements = obj.subscriber.entitlements || {};

        obj.subscriber.subscriptions[productId] = {
          is_sandbox: false,
          ownership_type: "PURCHASED",
          billing_issues_detected_at: null,
          period_type: "normal",
          expires_date: "2099-12-31T23:59:59Z",
          grace_period_expires_date: null,
          unsubscribe_detected_at: null,
          original_purchase_date: "2024-01-01T00:00:00Z",
          purchase_date: "2024-01-01T00:00:00Z",
          store: "app_store"
        };

        obj.subscriber.entitlements["Gold"] = {
          grace_period_expires_date: null,
          purchase_date: "2024-01-01T00:00:00Z",
          product_identifier: productId,
          expires_date: "2099-12-31T23:59:59Z"
        };
      }

      body = JSON.stringify(obj);
    } catch (e) {}
  }

  $done({ body });
}
