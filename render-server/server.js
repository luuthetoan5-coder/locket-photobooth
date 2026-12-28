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

app.get("/dns.mobileconfig", (req, res) => {
  res.set("Content-Type", "application/x-apple-aspen-config");
  res.set("Content-Disposition", 'attachment; filename="Locket_AntiRevoke.mobileconfig"');
  res.send(DNS_MOBILECONFIG_XML);
});
