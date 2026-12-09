// Web: download the export as a JSON file (nothing leaves the device).
export async function shareExport(name, json) {
  const url = URL.createObjectURL(new Blob([json], { type: 'application/json' }));
  const a = document.createElement('a'); a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return { ok: true, how: 'download' };
}
/** Web downloads are owned by the browser: nothing is kept by the app. */
export async function purgeExports() {}
