/**
 * Current pixel value of the CSS scale unit `--u` (see globals.css).
 * Use it when JS layout math has to agree with sizes written as N * var(--u).
 */
export function readUnitPx(): number {
  if (typeof document === "undefined") return 1;
  const probe = document.createElement("div");
  probe.style.cssText =
    "position:absolute;left:0;top:0;visibility:hidden;pointer-events:none;width:calc(1000 * var(--u, 1px));height:0";
  document.body.appendChild(probe);
  const u = probe.getBoundingClientRect().width / 1000;
  probe.remove();
  return u > 0 ? u : 1;
}
