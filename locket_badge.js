let body = $response.body;
if (body) {
  try {
    const obj = JSON.parse(body);
    if (obj && obj.result && obj.result.data) {
      obj.result.data.badge = "locket_gold_badge";
      body = JSON.stringify(obj);
    }
  } catch (e) {}
}
$done({ body });
