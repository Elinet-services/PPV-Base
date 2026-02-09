/**
 * Vrací query-string část pro source (např. "&source=registerForm").
 * Musí existovat, protože forgotPassword() ji volá: getSource(dataParams)
 *
 * @param {object} dataParams
 * @return {string}
 */
function getSource(dataParams) {
  try {
    const src =
      dataParams?.userParameters?.source ||
      dataParams?.source ||
      "";

    if (!src) return "";

    // jednoduchá sanitizace proti rozbití URL
    const safe = encodeURIComponent(String(src).trim());
    return `&source=${safe}`;
  } catch (e) {
    Logger.log("WARN getSource failed: %s", e && e.message ? e.message : String(e));
    return "";
  }
}
