const headers = Object.assign({}, $request.headers);

for (const key of Object.keys(headers)) {
  const lower = key.toLowerCase();
  if (lower === "x-revenuecat-etag" || lower === "if-none-match") {
    headers[key] = "";
  }
}

$done({ headers });
