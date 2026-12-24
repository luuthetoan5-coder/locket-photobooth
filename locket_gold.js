const ua = $request.headers["User-Agent"] || $request.headers["user-agent"] || "";
let body = $response.body;

if (body && ua.includes("Locket")) {
  try {
    const obj = JSON.parse(body);
    const productId = "com.locket02.premium.yearly";

    const subscriptionData = {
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

    const entitlementData = {
      grace_period_expires_date: null,
      purchase_date: "2024-01-01T00:00:00Z",
      product_identifier: productId,
      expires_date: "2099-12-31T23:59:59Z"
    };

    if (obj && obj.subscriber) {
      obj.subscriber.subscriptions = obj.subscriber.subscriptions || {};
      obj.subscriber.entitlements = obj.subscriber.entitlements || {};
      obj.subscriber.subscriptions[productId] = subscriptionData;
      obj.subscriber.entitlements["Gold"] = entitlementData;
    }

    body = JSON.stringify(obj);
  } catch (e) {
    // Giữ nguyên phản hồi gốc nếu không phải JSON hợp lệ
  }
}

$done({ body });
