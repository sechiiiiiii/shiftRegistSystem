// インフラ: Cookie への ShiftType 保存・復元（Base64）

function saveCookie() {
  try {
    var data = btoa(unescape(encodeURIComponent(JSON.stringify(shifts))));
    document.cookie = 'shifts=' + data + '; max-age=' + (365*24*3600) + '; path=/';
  } catch(e) {}
}

function loadCookie() {
  try {
    var m = document.cookie.match(/(?:^|;\s*)shifts=([^;]*)/);
    if (!m) return null;
    return JSON.parse(decodeURIComponent(escape(atob(m[1]))));
  } catch(e) { return null; }
}
