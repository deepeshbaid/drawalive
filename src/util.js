export const $ = (id) => document.getElementById(id);
export function notice(msg) {
  const n = $("notice");
  n.textContent = msg;
  n.classList.add("show");
  clearTimeout(n.t);
  n.t = setTimeout(() => n.classList.remove("show"), 3500);
}
export function download(data, filename, type = "application/octet-stream") {
  const url = URL.createObjectURL(new Blob([data], { type })),
    a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
}
export function esc(v) {
  return String(v)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}
export function modal(content) {
  const d = $("dialog");
  d.innerHTML =
    '<div class="inside"><button class="close" aria-label="Close">×</button>' +
    content +
    "</div>";
  d.querySelector(".close").onclick = () => d.close();
  d.onclick = (e) => {
    if (e.target === d) d.close();
  };
  if (!d.open) d.showModal();
  d.scrollTop = 0;
}
export function fileData(file) {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onerror = reject;
    r.onload = () => resolve(r.result);
    r.readAsDataURL(file);
  });
}
export function imageOf(src) {
  return new Promise((resolve, reject) => {
    const im = new Image();
    im.onload = () => resolve(im);
    im.onerror = reject;
    im.src = src;
  });
}
export const clamp = (n, min, max) => Math.max(min, Math.min(max, n));

// Capture the empty application shell before user data enters the document.
// Data is serialized as inert JSON. Re-exporting a shared file replaces the prior snapshot.
const embedded = $("snapshot");
export const snapshot = JSON.parse(embedded.textContent);
embedded.textContent = "null";
const shell = "<!doctype html>" + document.documentElement.outerHTML;
export function standalone(data, title) {
  if (!import.meta.env.PROD) {
    notice("Use the production build to export a standalone file.");
    return;
  }
  const payload = JSON.stringify(data).replaceAll("<", "\\u003c");
  download(
    shell.replace(
      '<script id="snapshot" type="application/json">null</script>',
      () =>
        '<script id="snapshot" type="application/json">' +
        payload +
        "</script>",
    ),
    title + ".html",
    "text/html;charset=utf-8",
  );
}
