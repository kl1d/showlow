/* Small Google AdSense box. Does nothing until AD_CLIENT is filled in.
   1. Sign up at adsense.google.com with the site kl1d.me
   2. Paste your publisher id below (looks like "ca-pub-1234567890123456")
   3. Create a "Display ad" unit in AdSense and paste its slot number into AD_SLOT
   Pages opt in by adding <div class="ad"></div> where the box should go. */
(function () {
  const AD_CLIENT = "ca-pub-7244804160041801";   // e.g. "ca-pub-1234567890123456"
  const AD_SLOT = "5314098822";     // e.g. "1234567890"
  const boxes = document.querySelectorAll(".ad");
  /* preview: on localhost (or any page opened with ?adpreview) show a stand-in box the size of a real ad,
     since Google only serves real ads on the approved domain */
  const local = /^(localhost|127\.0\.0\.1|\d+\.\d+\.\d+\.\d+)$/.test(location.hostname) || location.protocol === "file:";
  if (local || /[?&]adpreview\b/.test(location.search)) {
    boxes.forEach(box => {
      const h = +box.dataset.h || 100;
      box.innerHTML = '<div style="height:' + h + 'px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;border:2px dashed rgba(255,255,255,.3);border-radius:12px;color:var(--mut);font-size:14px"><b>إعلان</b><span dir="ltr" style="font-size:12px;opacity:.7">ad preview · ' + h + 'px tall</span></div>';
      box.hidden = false;
    });
    return;
  }
  /* the AdSense loader itself sits in each page's <head> (Google needs it there to verify the site);
     the box only gets filled once a slot number exists */
  if (!AD_CLIENT || !AD_SLOT || !boxes.length) return;
  boxes.forEach(box => {
    const ins = document.createElement("ins");
    ins.className = "adsbygoogle";
    ins.style.display = "block";
    ins.setAttribute("data-ad-client", AD_CLIENT);
    ins.setAttribute("data-ad-slot", AD_SLOT);
    if (box.dataset.h) ins.style.height = box.dataset.h + "px";   /* fixed-height banner (e.g. 60px in the solo game) */
    else { ins.setAttribute("data-ad-format", "horizontal"); ins.setAttribute("data-full-width-responsive", "true"); }
    box.appendChild(ins);
    box.hidden = false;
    try { (window.adsbygoogle = window.adsbygoogle || []).push({}); } catch (e) {}
  });
})();
