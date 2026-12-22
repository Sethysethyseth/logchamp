/** The palette's accent as [r, g, b], whatever form it was written in: a probe
 *  resolves the variable, a 1 px canvas turns it into bytes. For room/pix.js's rampFor. */
export function readAccent() {
  const probe = document.createElement("span");
  probe.style.cssText = "position:absolute;visibility:hidden;pointer-events:none;color:var(--color-interactive)";
  document.body.appendChild(probe);
  const c = document.createElement("canvas");
  c.width = 1;
  c.height = 1;
  const g = c.getContext("2d", { willReadFrequently: true });
  g.fillStyle = getComputedStyle(probe).color;
  g.fillRect(0, 0, 1, 1);
  probe.remove();
  return Array.from(g.getImageData(0, 0, 1, 1).data.slice(0, 3));
}
