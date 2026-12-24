/* =====================================================================
   BuildCalc Pro v2 — Core Calculator, Daily Dashboard & Visual Engine
   Zero login • Private localStorage • Light/Dark Mode • EN/HI/Hinglish
   ===================================================================== */
(function () {
  "use strict";

  const STORAGE_KEY = "buildcalc_pro_history_v1";
  const THEME_KEY = "buildcalc_pro_theme_v2";
  const LANG_KEY = "buildcalc_pro_lang_v2";

  const CFT_PER_CUM = 35.3147;
  const CFT_PER_BRASS = 100;
  const CEMENT_BAG_CUM = 0.0347; // ~50 kg bag volume

  let activePage = "calc";
  let activeCalc = "truck";
  let activeLang = "en";
  let lastResult = null;
  let deferredInstallPrompt = null;

  /* ---------- DEFAULTS & PRESETS ---------- */
  const DEFAULTS = {
    truck: {
      trLenFt: "10", trLenIn: "0", trWidFt: "6", trWidIn: "0", trHeiFt: "2", trHeiIn: "6",
      trMat: "sand", trAdjIn: "0", trRate: "55", trRateUnit: "cft", trTrips: "1",
      trExtra: "0", trDensity: "1600"
    },
    wall: {
      waLen: "20", waHei: "10", waThick: "9", waOpen: "21", waWaste: "5",
      waBrick: "std", waMix: "6", waRateBrick: "8", waRateCement: "390", waRateSand: "55"
    },
    slab: {
      slLen: "20", slWid: "15", slThick: "5", slGrade: "m20", slWaste: "5",
      slSteelToggle: true, slSteelKg: "80", slRateSteel: "68",
      slRateCement: "390", slRateSand: "55", slRateAgg: "48"
    },
    finish: {
      fnType: "both", fnLen: "12", fnWid: "10", fnHei: "10", fnOpen: "35",
      fnCoats: "2", fnTileSize: "2x2", fnCeiling: true, fnPutty: true,
      fnRatePaint: "320", fnRatePutty: "28", fnRateTile: "55", fnWaste: "10"
    }
  };

  const TRUCK_PRESETS = {
    pickup:   { trLenFt: 7,  trLenIn: 0, trWidFt: 4, trWidIn: 6, trHeiFt: 1, trHeiIn: 6 },
    trolley:  { trLenFt: 10, trLenIn: 0, trWidFt: 6, trWidIn: 0, trHeiFt: 2, trHeiIn: 6 },
    tipper6:  { trLenFt: 16, trLenIn: 0, trWidFt: 7, trWidIn: 0, trHeiFt: 4, trHeiIn: 0 },
    dumper10: { trLenFt: 20, trLenIn: 0, trWidFt: 7, trWidIn: 6, trHeiFt: 5, trHeiIn: 6 },
    hyva12:   { trLenFt: 22, trLenIn: 0, trWidFt: 7, trWidIn: 6, trHeiFt: 6, trHeiIn: 6 }
  };

  const WALL_PRESETS = {
    room9: { waLen: 10, waHei: 10, waThick: "9",   waOpen: 21 },
    part4: { waLen: 12, waHei: 10, waThick: "4.5", waOpen: 21 },
    bound: { waLen: 50, waHei: 6,  waThick: "9",   waOpen: 0  }
  };

  const SLAB_PRESETS = {
    small: { slLen: 10, slWid: 12, slThick: 5 },
    mid:   { slLen: 20, slWid: 30, slThick: 5 },
    big:   { slLen: 30, slWid: 40, slThick: 6 }
  };

  const MATERIAL_INFO = {
    sand:   { label: "River Sand / Ret (RBM)", density: 1600, top: "#fcd34d", left: "#f59e0b", right: "#b45309" },
    bajri:  { label: "Aggregate / Bajri (20mm)", density: 1550, top: "#cbd5e1", left: "#64748b", right: "#334155" },
    dust:   { label: "Stone Dust / Grit", density: 1700, top: "#7dd3fc", left: "#0ea5e9", right: "#0369a1" },
    soil:   { label: "Soil / Earth Filling", density: 1450, top: "#d97706", left: "#92400e", right: "#451a03" },
    rubble: { label: "Stone / Boulder Rubble", density: 1800, top: "#94a3b8", left: "#475569", right: "#1e293b" }
  };

  const CONCRETE_GRADES = {
    m10: { name: "M10 (1:3:6)",   c: 1, s: 3,   a: 6 },
    m15: { name: "M15 (1:2:4)",   c: 1, s: 2,   a: 4 },
    m20: { name: "M20 (1:1.5:3)", c: 1, s: 1.5, a: 3 },
    m25: { name: "M25 (1:1:2)",   c: 1, s: 1,   a: 2 }
  };

  const BRICK_SPECS = {
    std: { label: "Standard Red Brick (9×4.5×3\")", volWithMortar: 0.00255, netVol: 0.001984, mortarAdj: 1.15 },
    mod: { label: "Modular Brick (190×90×90 mm)",   volWithMortar: 0.00200, netVol: 0.001539, mortarAdj: 1.12 },
    aac: { label: "AAC Block (24×8×8\")",           volWithMortar: 0.02520, netVol: 0.022680, mortarAdj: 1.05 }
  };

  const TILE_SIZES = {
    "2x2":     { label: "2×2 ft",     area: 4,    cols: 2,   rows: 2 },
    "2x4":     { label: "2×4 ft",     area: 8,    cols: 2,   rows: 4 },
    "1x1":     { label: "1×1 ft",     area: 1,    cols: 1,   rows: 1 },
    "1.5x1.5": { label: "1.5×1.5 ft", area: 2.25, cols: 1.5, rows: 1.5 }
  };

  const CALC_LABELS = {
    truck: "Truck / Trolley",
    wall: "Brick Wall",
    slab: "Slab / Roof",
    finish: "Paint & Tile"
  };

  /* ---------- LANGUAGE DICTIONARY (EN / HI / HINGLISH) ---------- */
  const I18N = {
    en: {
      brandSub: "Material & Load Estimator",
      installApp: "Install App",
      allTools: "All Tools",
      navCalc: "Calculators",
      navDash: "Daily Dashboard",
      navGuide: "Guide & Formulas",
      navLegal: "About & Legal",
      heroTitle: "Simple Construction Material & Truck Load Calculator",
      heroSub: "Pick a calculator below, enter your size & market rate, and get an instant approximate material estimate, visual preview, printable slip & WhatsApp summary.",
      savedToday: "saved today",
      tabTruck: "Truck / Trolley",
      tabWall: "Brick Wall",
      tabSlab: "Slab / Roof",
      tabFinish: "Paint & Tile",
      jumpResult: "View Live Calculation & Slip ↓",
      truckHead: "Truck / Trolley Measurements",
      lblQuickPreset: "Quick Vehicle Size (Optional — tap to auto-fill)",
      lblLength: "Length (L)",
      lblWidth: "Width (W)",
      lblHeight: "Load Height (H)",
      lblMaterial: "Material Type",
      lblAdjust: "Heap (+) or Short (−) in Inches",
      lblRate: "Rate (₹)",
      lblRatePer: "Price Unit",
      lblTrips: "Number of Trips",
      lblExtra: "Transport / Unloading (₹)",
      lblDensity: "Approx. Density (kg/m³)",
      truckHint: "Quick Tip: 1 Brass = 100 CFT • 1 m³ = 35.3147 CFT. Weight is an estimate based on average density.",
      wallHead: "Brick Wall & Mortar Inputs",
      lblWallLen: "Wall Length (ft)",
      lblWallHei: "Wall Height (ft)",
      lblWallThick: "Wall Thickness",
      lblOpenings: "Doors / Windows Area (sq.ft)",
      lblWastage: "Breakage / Wastage (%)",
      lblBrickSize: "Brick / Block Type",
      lblMortar: "Mortar Mix (Cement : Sand)",
      lblRateBrick: "Brick (₹/pc)",
      lblRateCement: "Cement (₹/bag)",
      lblRateSand: "Sand (₹/CFT)",
      slabHead: "Slab / Roof / Floor Concrete",
      lblSlabLen: "Length (ft)",
      lblSlabWid: "Width (ft)",
      lblSlabThick: "Thickness (in)",
      lblMixGrade: "Concrete Grade (C : S : A)",
      lblWasteShort: "Wastage Allowance (%)",
      lblAddSteel: "Include approximate Steel / Rebar estimate",
      lblSteelKg: "Steel Thumb Rule (kg / m³)",
      lblRateSteel: "Steel Rate (₹ / kg)",
      slabHint: "Important: Dry volume factor 1.54 is used for planning only. Always confirm structural steel spacing, thickness & mix grade with a qualified civil engineer.",
      finishHead: "Room Paint, Putty & Floor Tile",
      lblEstMode: "What do you want to calculate?",
      lblRoomLen: "Room Len (ft)",
      lblRoomWid: "Room Wid (ft)",
      lblRoomHei: "Height (ft)",
      lblCoats: "Paint Coats",
      lblTileSize: "Tile Size",
      siteHead: "Optional: Add Site Name, Party & Vehicle No.",
      btnSave: "Save to Dashboard",
      btnPdf: "Print / PDF"
    },
    hi: {
      brandSub: "मटेरियल व लोड कैलकुलेटर",
      installApp: "ऐप इंस्टॉल करें",
      allTools: "सभी टूल्स",
      navCalc: "कैलकुलेटर",
      navDash: "दैनिक डैशबोर्ड",
      navGuide: "गाइड व फॉर्मूले",
      navLegal: "अबाउट व नियम",
      heroTitle: "आसान कंस्ट्रक्शन मटेरियल और ट्रक लोड कैलकुलेटर",
      heroSub: "नीचे कैलकुलेटर चुनें, नाप और रेट भरें, और तुरंत अनुमानित हिसाब, लाइव चित्र, प्रिंट स्लिप और व्हाट्सएप समरी पाएं।",
      savedToday: "आज सेव किए",
      tabTruck: "ट्रक / ट्रॉली",
      tabWall: "ईंट दीवार",
      tabSlab: "छत / स्लैब",
      tabFinish: "पेंट और टाइल",
      jumpResult: "लाइव रिजल्ट और स्लिप देखें ↓",
      truckHead: "ट्रक / ट्रॉली की नाप",
      lblQuickPreset: "गाड़ी साइज जल्दी भरें (वैकल्पिक — टैप करें)",
      lblLength: "लंबाई (L)",
      lblWidth: "चौड़ाई (W)",
      lblHeight: "ऊंचाई / भराई (H)",
      lblMaterial: "माल का प्रकार",
      lblAdjust: "ऊपर ढेर (+) या कम (−) इंच",
      lblRate: "रेट (₹)",
      lblRatePer: "प्रति यूनिट",
      lblTrips: "चक्कर / ट्रिप",
      lblExtra: "भाड़ा / अनलोडिंग (₹)",
      lblDensity: "अनुमानित घनत्व (kg/m³)",
      truckHint: "सूत्र: 1 ब्रास = 100 CFT • 1 m³ = 35.3147 CFT। नमी और माल के प्रकार से वजन बदल सकता है।",
      wallHead: "ईंट दीवार और मसाला विवरण",
      lblWallLen: "दीवार लंबाई (ft)",
      lblWallHei: "दीवार ऊंचाई (ft)",
      lblWallThick: "दीवार मोटाई",
      lblOpenings: "दरवाजा / खिड़की (sq.ft)",
      lblWastage: "टूट-फूट / वेस्टेज (%)",
      lblBrickSize: "ईंट / ब्लॉक का प्रकार",
      lblMortar: "मसाला अनुपात (सीमेंट : रेत)",
      lblRateBrick: "ईंट (₹/पीस)",
      lblRateCement: "सीमेंट (₹/बैग)",
      lblRateSand: "रेत (₹/CFT)",
      slabHead: "छत / स्लैब / फर्श कंक्रीट",
      lblSlabLen: "लंबाई (ft)",
      lblSlabWid: "चौड़ाई (ft)",
      lblSlabThick: "मोटाई (इंच)",
      lblMixGrade: "कंक्रीट ग्रेड (C : S : A)",
      lblWasteShort: "वेस्टेज अनुमान (%)",
      lblAddSteel: "अनुमानित सरिया / स्टील जोड़ें",
      lblSteelKg: "सरिया अनुमान (kg / m³)",
      lblRateSteel: "सरिया रेट (₹ / kg)",
      slabHint: "महत्वपूर्ण: ड्राई वॉल्यूम फैक्टर 1.54 केवल योजना के लिए है। छत डालने से पहले सिविल इंजीनियर से सरिया डिजाइन जरूर जांचवाएं।",
      finishHead: "कमरा पेंट, पुट्टी और फर्श टाइल",
      lblEstMode: "आप क्या जोड़ना चाहते हैं?",
      lblRoomLen: "लंबाई (ft)",
      lblRoomWid: "चौड़ाई (ft)",
      lblRoomHei: "ऊंचाई (ft)",
      lblCoats: "पेंट कोट",
      lblTileSize: "टाइल साइज",
      siteHead: "वैकल्पिक: साइट नाम, पार्टी और गाड़ी नंबर",
      btnSave: "डैशबोर्ड में सेव करें",
      btnPdf: "प्रिंट / PDF"
    },
    hinglish: {
      brandSub: "Material & Load Hisaab",
      installApp: "App Install",
      allTools: "All Tools",
      navCalc: "Calculators",
      navDash: "Daily Dashboard",
      navGuide: "Guide & Formulas",
      navLegal: "About & Legal",
      heroTitle: "Aasaan Construction Material & Truck Load Calculator",
      heroSub: "Neeche calculator chuno, naap aur market rate bharo, aur turant approx hisaab, visual preview, print slip aur WhatsApp summary pao.",
      savedToday: "aaj save kiye",
      tabTruck: "Truck / Trolley",
      tabWall: "Eent Deewar",
      tabSlab: "Chhat / Slab",
      tabFinish: "Paint & Tile",
      jumpResult: "Live Result aur Slip Dekho ↓",
      truckHead: "Truck / Trolley Ki Naap",
      lblQuickPreset: "Quick Gaadi Size (Optional — tap karke auto-fill karo)",
      lblLength: "Lambai (L)",
      lblWidth: "Chaudai (W)",
      lblHeight: "Uchai / Load (H)",
      lblMaterial: "Maal Ka Type",
      lblAdjust: "Dher (+) ya Kam (−) Inch",
      lblRate: "Rate (₹)",
      lblRatePer: "Price Unit",
      lblTrips: "Trips / Chakkar",
      lblExtra: "Bhaada / Unloading (₹)",
      lblDensity: "Approx Density (kg/m³)",
      truckHint: "Quick Tip: 1 Brass = 100 CFT • 1 m³ = 35.3147 CFT. Nami aur stone size se asli weight alag ho sakta hai.",
      wallHead: "Eent Deewar & Masala Details",
      lblWallLen: "Deewar Lambai (ft)",
      lblWallHei: "Deewar Uchai (ft)",
      lblWallThick: "Deewar Motai",
      lblOpenings: "Darwaza / Khidki (sq.ft)",
      lblWastage: "Toot-Foot / Waste (%)",
      lblBrickSize: "Eent / Block Type",
      lblMortar: "Masala Mix (Cement : Sand)",
      lblRateBrick: "Eent (₹/pc)",
      lblRateCement: "Cement (₹/bag)",
      lblRateSand: "Ret (₹/CFT)",
      slabHead: "Chhat / Slab / Farsh Concrete",
      lblSlabLen: "Lambai (ft)",
      lblSlabWid: "Chaudai (ft)",
      lblSlabThick: "Motai (inch)",
      lblMixGrade: "Concrete Grade (C : S : A)",
      lblWasteShort: "Wastage (%)",
      lblAddSteel: "Approx Sariya / Steel Jodein",
      lblSteelKg: "Sariya Rule (kg / m³)",
      lblRateSteel: "Sariya Rate (₹ / kg)",
      slabHint: "Zaroori: Dry volume factor 1.54 sirf planning ke liye hai. Real casting se pehle civil engineer se verify zaroor karayein.",
      finishHead: "Room Paint, Putty & Floor Tile",
      lblEstMode: "Kya calculate karna hai?",
      lblRoomLen: "Room Lambai (ft)",
      lblRoomWid: "Room Chaudai (ft)",
      lblRoomHei: "Uchai (ft)",
      lblCoats: "Paint Coats",
      lblTileSize: "Tile Size",
      siteHead: "Optional: Site Name, Party & Gaadi No.",
      btnSave: "Dashboard Mein Save",
      btnPdf: "Print / PDF"
    }
  };

  /* ---------- SAFE HELPERS ---------- */
  const $ = (id) => document.getElementById(id);
  const on = (el, ev, fn) => { if (el) el.addEventListener(ev, fn); };

  const num = (id, fallback = 0) => {
    const el = $(id);
    if (!el) return fallback;
    const v = parseFloat(el.value);
    return Number.isFinite(v) ? v : fallback;
  };

  const escHtml = (str) =>
    String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");

  const fmtINR = (val) => "₹" + Math.round(Number(val) || 0).toLocaleString("en-IN");
  const fmtNum = (val, dec = 2) =>
    (Number(val) || 0).toLocaleString("en-IN", { minimumFractionDigits: dec, maximumFractionDigits: dec });
  const fmtCompact = (val) => {
    const n = Math.round(Number(val) || 0);
    if (n >= 100000) return "₹" + (n / 100000).toFixed(1) + "L";
    if (n >= 1000) return "₹" + (n / 1000).toFixed(n >= 10000 ? 0 : 1) + "k";
    return "₹" + n;
  };

  const localDateStr = (d = new Date()) => {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${y}-${m}-${day}`;
  };

  function showToast(msg) {
    const el = $("toast");
    if (!el) return;
    el.textContent = msg;
    el.classList.add("show");
    clearTimeout(showToast._timer);
    showToast._timer = setTimeout(() => el.classList.remove("show"), 2600);
  }

  function copyTextSafe(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text).catch(() => fallbackCopy(text));
    }
    return Promise.resolve(fallbackCopy(text));
  }

  function fallbackCopy(text) {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.focus();
    ta.select();
    try { document.execCommand("copy"); } catch (_) {}
    document.body.removeChild(ta);
  }

  /* ---------- THEME (LIGHT DEFAULT / DARK TOGGLE) ---------- */
  function applyTheme(theme) {
    const mode = theme === "dark" ? "dark" : "light";
    document.documentElement.setAttribute("data-theme", mode);
    const btn = $("themeToggleBtn");
    if (btn) btn.textContent = mode === "dark" ? "☀️" : "🌙";
    const meta = $("metaThemeColor");
    if (meta) meta.setAttribute("content", mode === "dark" ? "#0f172a" : "#1d4ed8");
    try { localStorage.setItem(THEME_KEY, mode); } catch (_) {}
    if (lastResult && activePage === "calc") drawVisual(lastResult.draw);
  }

  /* ---------- LANGUAGE ---------- */
  function applyLanguage(lang) {
    activeLang = I18N[lang] ? lang : "en";
    const dict = I18N[activeLang];
    document.querySelectorAll("[data-i18n]").forEach((el) => {
      const key = el.getAttribute("data-i18n");
      if (dict[key]) el.textContent = dict[key];
    });
    const sel = $("langSelect");
    if (sel && sel.value !== activeLang) sel.value = activeLang;
    try { localStorage.setItem(LANG_KEY, activeLang); } catch (_) {}
  }

  /* ---------- PAGE NAVIGATION ---------- */
  function switchPage(pageName) {
    const valid = ["calc", "dashboard", "guide", "legal"];
    activePage = valid.includes(pageName) ? pageName : "calc";

    document.querySelectorAll(".app-page").forEach((sec) => {
      sec.classList.toggle("active", sec.id === `page-${activePage}`);
    });
    document.querySelectorAll(".page-tab").forEach((btn) => {
      btn.classList.toggle("active", btn.getAttribute("data-page") === activePage);
    });

    if (activePage === "dashboard") {
      renderDashboard();
    } else if (activePage === "calc") {
      recalc();
    }
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  /* ---------- CALCULATOR SWITCH ---------- */
  function switchCalc(calcName) {
    const valid = ["truck", "wall", "slab", "finish"];
    activeCalc = valid.includes(calcName) ? calcName : "truck";

    document.querySelectorAll(".calc-card-btn").forEach((btn) => {
      const isAct = btn.getAttribute("data-calc") === activeCalc;
      btn.classList.toggle("active", isAct);
      btn.setAttribute("aria-selected", isAct ? "true" : "false");
    });
    document.querySelectorAll(".calc-pane").forEach((pane) => {
      pane.classList.toggle("active", pane.id === `pane-${activeCalc}`);
    });

    recalc();
  }

  /* ---------- PRESET ACTIVE HIGHLIGHT SYNC ---------- */
  function syncPresetHighlights() {
    document.querySelectorAll("[data-truck-preset]").forEach((btn) => {
      const p = TRUCK_PRESETS[btn.getAttribute("data-truck-preset")];
      const match = p && Object.keys(p).every((k) => num(k, -1) === Number(p[k]));
      btn.classList.toggle("active", Boolean(match));
    });
    document.querySelectorAll("[data-wall-preset]").forEach((btn) => {
      const p = WALL_PRESETS[btn.getAttribute("data-wall-preset")];
      const match = p &&
        num("waLen", -1) === Number(p.waLen) &&
        num("waHei", -1) === Number(p.waHei) &&
        $("waThick").value === String(p.waThick) &&
        num("waOpen", -1) === Number(p.waOpen);
      btn.classList.toggle("active", Boolean(match));
    });
    document.querySelectorAll("[data-slab-preset]").forEach((btn) => {
      const p = SLAB_PRESETS[btn.getAttribute("data-slab-preset")];
      const match = p &&
        num("slLen", -1) === Number(p.slLen) &&
        num("slWid", -1) === Number(p.slWid) &&
        num("slThick", -1) === Number(p.slThick);
      btn.classList.toggle("active", Boolean(match));
    });
  }

  /* ---------- 4 CALCULATOR ENGINES ---------- */
  function calcTruck() {
    const lf = Math.max(0, num("trLenFt"));
    const li = Math.max(0, num("trLenIn"));
    const wf = Math.max(0, num("trWidFt"));
    const wi = Math.max(0, num("trWidIn"));
    const hf = Math.max(0, num("trHeiFt"));
    const hi = Math.max(0, num("trHeiIn"));
    const adjIn = num("trAdjIn");

    const L = lf + li / 12;
    const W = wf + wi / 12;
    const H = Math.max(0, hf + (hi + adjIn) / 12);

    const matKey = $("trMat").value;
    const mat = MATERIAL_INFO[matKey] || MATERIAL_INFO.sand;
    const density = Math.max(400, num("trDensity", mat.density));
    const trips = Math.max(1, Math.round(num("trTrips", 1)));
    const rate = Math.max(0, num("trRate"));
    const rateUnit = $("trRateUnit").value;
    const extra = Math.max(0, num("trExtra"));

    const totalCft = L * W * H * trips;
    const totalBrass = totalCft / CFT_PER_BRASS;
    const totalCum = totalCft / CFT_PER_CUM;
    const approxTon = (totalCum * density) / 1000;

    let matCost = 0;
    let unitLbl = "CFT";
    if (rateUnit === "cft") { matCost = totalCft * rate; unitLbl = "CFT"; }
    else if (rateUnit === "brass") { matCost = totalBrass * rate; unitLbl = "Brass"; }
    else if (rateUnit === "cum") { matCost = totalCum * rate; unitLbl = "m³"; }
    else if (rateUnit === "ton") { matCost = approxTon * rate; unitLbl = "Ton"; }

    const grand = matCost + extra;
    const badge = `${lf}'${li}" × ${wf}'${wi}" × ${hf}'${hi}"${adjIn ? (adjIn > 0 ? ` (+${adjIn}")` : ` (${adjIn}")`) : ""}`;

    const rows = [
      {
        item: `${mat.label} (${trips} Load${trips > 1 ? "s" : ""})`,
        qty: `${fmtNum(totalCft, 2)} CFT (${fmtNum(totalBrass, 2)} Brass)`,
        rate: `₹${fmtNum(rate, 2)} / ${unitLbl}`,
        amt: matCost
      }
    ];
    if (extra > 0) {
      rows.push({ item: "Transport / Unloading Charges", qty: "Fixed", rate: "—", amt: extra });
    }

    return {
      type: "truck",
      title: "Truck / Trolley Material Load Estimate",
      visualTitle: "📐 Visual Load Box Preview",
      visualBadge: badge,
      dims: `Size: ${fmtNum(L, 2)} ft × ${fmtNum(W, 2)} ft × ${fmtNum(H, 2)} ft${trips > 1 ? ` × ${trips} trips` : ""} | Approx. Weight: ~${fmtNum(approxTon, 2)} Ton (@ ${density} kg/m³)`,
      kpis: [
        { lbl: "Total CFT", val: fmtNum(totalCft, 2) },
        { lbl: "Total Brass", val: fmtNum(totalBrass, 2) },
        { lbl: "Cubic Meter", val: `${fmtNum(totalCum, 2)} m³` },
        { lbl: `Est. Cost (~${fmtNum(approxTon, 1)}T)`, val: fmtINR(grand) }
      ],
      rows,
      grand,
      note: "1 Brass = 100 CFT • 1 m³ = 35.3147 CFT. Actual weight varies with moisture, compaction, and stone size.",
      draw: { mode: "truck", L, W, H, adjIn, top: mat.top, left: mat.left, right: mat.right, trips }
    };
  }

  function calcWall() {
    const len = Math.max(0.5, num("waLen"));
    const hei = Math.max(0.5, num("waHei"));
    const thickIn = parseFloat($("waThick").value) || 9;
    const open = Math.max(0, num("waOpen"));
    const brickKey = $("waBrick").value;
    const spec = BRICK_SPECS[brickKey] || BRICK_SPECS.std;
    const sandPart = parseInt($("waMix").value, 10) || 6;
    const wastePct = Math.max(0, num("waWaste"));

    const rateBrick = Math.max(0, num("waRateBrick"));
    const rateCement = Math.max(0, num("waRateCement"));
    const rateSand = Math.max(0, num("waRateSand"));

    const grossSqFt = len * hei;
    const netSqFt = Math.max(0, grossSqFt - open);
    const wallVolCft = netSqFt * (thickIn / 12);
    const wallVolCum = wallVolCft / CFT_PER_CUM;

    const baseBricks = wallVolCum / spec.volWithMortar;
    const totalBricks = Math.ceil(baseBricks * (1 + wastePct / 100));

    let wetMortarCum = Math.max(0, wallVolCum - baseBricks * spec.netVol) * spec.mortarAdj;
    if (brickKey === "aac") wetMortarCum = Math.max(wetMortarCum, wallVolCum * 0.08);
    const dryMortarCum = wetMortarCum * 1.33;

    const mixSum = 1 + sandPart;
    const cementBags = Math.ceil((dryMortarCum * (1 / mixSum)) / CEMENT_BAG_CUM);
    const sandCft = dryMortarCum * (sandPart / mixSum) * CFT_PER_CUM;

    const costBrick = totalBricks * rateBrick;
    const costCement = cementBags * rateCement;
    const costSand = sandCft * rateSand;
    const grand = costBrick + costCement + costSand;

    return {
      type: "wall",
      title: "Brick Wall & Mortar Material Estimate",
      visualTitle: "🧱 Visual Wall Elevation Preview",
      visualBadge: `${len} ft × ${hei} ft (${thickIn}")`,
      dims: `Gross: ${fmtNum(grossSqFt, 1)} sq.ft | Openings: −${fmtNum(open, 1)} sq.ft | Net Wall: ${fmtNum(netSqFt, 1)} sq.ft (${fmtNum(wallVolCft, 1)} CFT) | Mix 1:${sandPart}`,
      kpis: [
        { lbl: brickKey === "aac" ? "AAC Blocks" : "Total Bricks", val: totalBricks.toLocaleString("en-IN") },
        { lbl: "Cement (50kg)", val: `${cementBags} Bags` },
        { lbl: "Mortar Sand", val: `${fmtNum(sandCft, 1)} CFT` },
        { lbl: "Est. Cost", val: fmtINR(grand) }
      ],
      rows: [
        { item: `${spec.label} (+${wastePct}% waste)`, qty: `${totalBricks.toLocaleString("en-IN")} Nos`, rate: `₹${fmtNum(rateBrick, 2)} / pc`, amt: costBrick },
        { item: `Cement (50kg Bags, Mix 1:${sandPart})`, qty: `${cementBags} Bags`, rate: `₹${fmtNum(rateCement, 0)} / bag`, amt: costCement },
        { item: "Sand / Ret for Mortar", qty: `${fmtNum(sandCft, 2)} CFT (${fmtNum(sandCft / 100, 2)} Brass)`, rate: `₹${fmtNum(rateSand, 2)} / CFT`, amt: costSand }
      ],
      grand,
      note: "Uses 1.33 dry mortar factor plus selected wastage %. Actual consumption varies with joint thickness and brick dimensions.",
      draw: { mode: "wall", len, hei, thickIn, open, brickKey }
    };
  }

  function calcSlab() {
    const len = Math.max(1, num("slLen"));
    const wid = Math.max(1, num("slWid"));
    const thickIn = Math.max(1, num("slThick"));
    const grade = CONCRETE_GRADES[$("slGrade").value] || CONCRETE_GRADES.m20;
    const wastePct = Math.max(0, num("slWaste"));
    const incSteel = $("slSteelToggle").checked;
    const steelKgPerCum = Math.max(0, num("slSteelKg"));

    const rSteel = Math.max(0, num("slRateSteel"));
    const rCement = Math.max(0, num("slRateCement"));
    const rSand = Math.max(0, num("slRateSand"));
    const rAgg = Math.max(0, num("slRateAgg"));

    const areaSqFt = len * wid;
    const wetVolCft = areaSqFt * (thickIn / 12);
    const wetVolCum = wetVolCft / CFT_PER_CUM;
    const dryVolCum = wetVolCum * 1.54 * (1 + wastePct / 100);

    const sum = grade.c + grade.s + grade.a;
    const cementBags = Math.ceil((dryVolCum * (grade.c / sum)) / CEMENT_BAG_CUM);
    const sandCft = dryVolCum * (grade.s / sum) * CFT_PER_CUM;
    const aggCft = dryVolCum * (grade.a / sum) * CFT_PER_CUM;
    const steelKg = incSteel ? wetVolCum * steelKgPerCum * (1 + wastePct / 100) : 0;

    const costCement = cementBags * rCement;
    const costSand = sandCft * rSand;
    const costAgg = aggCft * rAgg;
    const costSteel = steelKg * rSteel;
    const grand = costCement + costSand + costAgg + costSteel;

    const rows = [
      { item: `Cement (${grade.name}, 50kg Bags)`, qty: `${cementBags} Bags`, rate: `₹${fmtNum(rCement, 0)} / bag`, amt: costCement },
      { item: "Coarse River Sand", qty: `${fmtNum(sandCft, 1)} CFT (${fmtNum(sandCft / 100, 2)} Brass)`, rate: `₹${fmtNum(rSand, 2)} / CFT`, amt: costSand },
      { item: "Aggregate / Bajri (10–20mm)", qty: `${fmtNum(aggCft, 1)} CFT (${fmtNum(aggCft / 100, 2)} Brass)`, rate: `₹${fmtNum(rAgg, 2)} / CFT`, amt: costAgg }
    ];
    if (incSteel) {
      rows.push({
        item: `Approx. Steel / Rebar (@ ${steelKgPerCum} kg/m³)`,
        qty: `${fmtNum(steelKg, 0)} kg`,
        rate: `₹${fmtNum(rSteel, 0)} / kg`,
        amt: costSteel
      });
    }

    return {
      type: "slab",
      title: "Concrete Slab / Roof Material Estimate",
      visualTitle: "🏗️ Visual 3D Slab Preview",
      visualBadge: `${len} ft × ${wid} ft × ${thickIn}" (${grade.name.split(" ")[0]})`,
      dims: `Area: ${fmtNum(areaSqFt, 1)} sq.ft | Wet Volume: ${fmtNum(wetVolCft, 1)} CFT (${fmtNum(wetVolCum, 2)} m³) | Dry factor 1.54 + ${wastePct}%`,
      kpis: [
        { lbl: "Cement (50kg)", val: `${cementBags} Bags` },
        { lbl: "Sand", val: `${fmtNum(sandCft, 0)} CFT` },
        { lbl: "Aggregate", val: `${fmtNum(aggCft, 0)} CFT` },
        { lbl: incSteel ? `Cost (~${fmtNum(steelKg, 0)}kg steel)` : "Est. Cost", val: fmtINR(grand) }
      ],
      rows,
      grand,
      note: "Steel weight is a planning thumb rule only. Confirm slab thickness, concrete grade, and bar spacing with a licensed civil engineer.",
      draw: { mode: "slab", len, wid, thickIn, incSteel }
    };
  }

  function calcFinish() {
    const mode = $("fnType").value;
    const len = Math.max(1, num("fnLen"));
    const wid = Math.max(1, num("fnWid"));
    const hei = Math.max(6, num("fnHei"));
    const open = Math.max(0, num("fnOpen"));
    const coats = parseInt($("fnCoats").value, 10) || 2;
    const tileKey = $("fnTileSize").value;
    const tile = TILE_SIZES[tileKey] || TILE_SIZES["2x2"];
    const incCeil = $("fnCeiling").checked;
    const incPutty = $("fnPutty").checked;

    const rPaint = Math.max(0, num("fnRatePaint"));
    const rPutty = Math.max(0, num("fnRatePutty"));
    const rTile = Math.max(0, num("fnRateTile"));
    const wastePct = Math.max(0, num("fnWaste"));

    const floorSqFt = len * wid;
    const wallSqFt = Math.max(0, 2 * (len + wid) * hei - open);
    const ceilSqFt = incCeil ? floorSqFt : 0;
    const paintArea = wallSqFt + ceilSqFt;

    const paintLitres = mode === "tile" ? 0 : (paintArea * coats) / 120;
    const puttyKg = (incPutty && mode !== "tile") ? Math.ceil(paintArea / 15) : 0;
    const tileReqSqFt = mode === "paint" ? 0 : floorSqFt * (1 + wastePct / 100);
    const tileCount = mode === "paint" ? 0 : Math.ceil(tileReqSqFt / tile.area);

    const costPaint = Math.ceil(paintLitres) * rPaint;
    const costPutty = puttyKg * rPutty;
    const costTile = tileReqSqFt * rTile;
    const grand = costPaint + costPutty + costTile;

    const rows = [];
    if (mode !== "tile") {
      rows.push({
        item: `Interior Paint (${coats} Coat${coats > 1 ? "s" : ""}, ~120 sq.ft/L/coat)`,
        qty: `${fmtNum(paintLitres, 1)} L (Buy ${Math.ceil(paintLitres)} L)`,
        rate: `₹${fmtNum(rPaint, 0)} / L`,
        amt: costPaint
      });
      if (incPutty) {
        rows.push({
          item: "Wall Putty (2 Coats, ~15 sq.ft/kg)",
          qty: `${puttyKg} kg`,
          rate: `₹${fmtNum(rPutty, 0)} / kg`,
          amt: costPutty
        });
      }
    }
    if (mode !== "paint") {
      rows.push({
        item: `Floor Tiles ${tile.label} (+${wastePct}% waste)`,
        qty: `${fmtNum(tileReqSqFt, 1)} sq.ft (~${tileCount} tiles)`,
        rate: `₹${fmtNum(rTile, 0)} / sq.ft`,
        amt: costTile
      });
    }

    return {
      type: "finish",
      title: "Room Paint, Putty & Floor Tile Estimate",
      visualTitle: "🎨 Visual Room Floor Plan",
      visualBadge: `${len} ft × ${wid} ft × ${hei} ft`,
      dims: `Floor: ${fmtNum(floorSqFt, 1)} sq.ft | Net Walls: ${fmtNum(wallSqFt, 1)} sq.ft${incCeil ? ` | Ceiling: ${fmtNum(ceilSqFt, 1)} sq.ft` : ""}`,
      kpis: [
        { lbl: mode === "tile" ? "Floor Area" : "Paint Needed", val: mode === "tile" ? `${fmtNum(floorSqFt, 0)} ft²` : `${Math.ceil(paintLitres)} L` },
        { lbl: "Wall Putty", val: (incPutty && mode !== "tile") ? `${puttyKg} kg` : "—" },
        { lbl: mode === "paint" ? "Paint Area" : `Tiles (${tile.label})`, val: mode === "paint" ? `${fmtNum(paintArea, 0)} ft²` : `${tileCount} pcs` },
        { lbl: "Est. Cost", val: fmtINR(grand) }
      ],
      rows,
      grand,
      note: "Coverage assumes smooth primed walls (~120 sq.ft/L per coat). Rough plaster or dark-to-light repainting can need extra primer & paint.",
      draw: { mode: "finish", len, wid, hei, tileCols: tile.cols, tileRows: tile.rows, showTile: mode !== "paint" }
    };
  }

  /* ---------- RENDER LIVE RESULT & SLIP ---------- */
  function renderResult(res) {
    lastResult = res;

    $("visualTitle").textContent = res.visualTitle;
    $("visualBadge").textContent = res.visualBadge;

    for (let i = 0; i < 4; i++) {
      $(`kpi${i + 1}Lbl`).textContent = res.kpis[i].lbl;
      $(`kpi${i + 1}Val`).textContent = res.kpis[i].val;
    }

    const site = $("siteName").value.trim();
    const ref = $("refNote").value.trim().toUpperCase();
    const dateVal = $("estDate").value || localDateStr();

    const rowsHtml = res.rows.map((r) => `
      <tr>
        <td>${escHtml(r.item)}</td>
        <td>${escHtml(r.qty)}</td>
        <td class="num">${escHtml(r.rate)}</td>
        <td class="num">${fmtINR(r.amt)}</td>
      </tr>
    `).join("");

    $("estimateSheet").innerHTML = `
      <div class="slip-legal-banner">
        Approximate Planning Estimate Only &mdash; Not an Official Weighbridge Slip or Tax Invoice
      </div>
      <div class="slip-head">
        <div>
          <strong>BuildCalc Pro</strong>
          <span>${escHtml(res.title)}</span>
        </div>
        <div class="slip-meta">
          <div><strong>Date:</strong> ${escHtml(dateVal)}</div>
          ${site ? `<div><strong>Site/Party:</strong> ${escHtml(site)}</div>` : ""}
          ${ref ? `<div><strong>Ref/Vehicle:</strong> ${escHtml(ref)}</div>` : ""}
        </div>
      </div>
      <div class="slip-dims">${escHtml(res.dims)}</div>
      <table class="slip-table">
        <thead>
          <tr>
            <th>Material / Item</th>
            <th>Approx. Qty</th>
            <th style="text-align:right;">Rate</th>
            <th style="text-align:right;">Amount</th>
          </tr>
        </thead>
        <tbody>
          ${rowsHtml}
          <tr class="total-row">
            <td colspan="3">Estimated Total Cost</td>
            <td class="num">${fmtINR(res.grand)}</td>
          </tr>
        </tbody>
      </table>
      <div class="slip-foot">
        <strong>Note:</strong> ${escHtml(res.note)}<br />
        Please verify physical quantities &amp; market rates before purchase or billing. Free tool: <strong>sahilansari-ui.github.io/buildcalc/</strong>
      </div>
    `;

    drawVisual(res.draw);
  }

  /* ---------- THEME-AWARE CANVAS VISUALIZER ---------- */
  function drawVisual(d) {
    const canvas = $("visualCanvas");
    if (!canvas || !canvas.getContext || !d) return;

    const isDark = document.documentElement.getAttribute("data-theme") === "dark";
    const bgColor = isDark ? "#0f172a" : "#f8fafc";
    const gridColor = isDark ? "rgba(148,163,184,0.12)" : "rgba(100,116,139,0.14)";
    const outlineColor = isDark ? "#60a5fa" : "#1d4ed8";
    const textMain = isDark ? "#f1f5f9" : "#0f172a";
    const textBlue = isDark ? "#93c5fd" : "#1e40af";
    const textGreen = isDark ? "#6ee7b7" : "#047857";
    const textAmber = isDark ? "#fcd34d" : "#b45309";

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const cw = Math.max(280, Math.floor(canvas.getBoundingClientRect().width) || 640);
    const ch = 215;
    canvas.width = cw * dpr;
    canvas.height = ch * dpr;

    const ctx = canvas.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // Background + subtle drafting grid
    ctx.fillStyle = bgColor;
    ctx.fillRect(0, 0, cw, ch);
    ctx.strokeStyle = gridColor;
    ctx.lineWidth = 1;
    for (let x = 0; x < cw; x += 24) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, ch); ctx.stroke();
    }
    for (let y = 0; y < ch; y += 24) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(cw, y); ctx.stroke();
    }

    const cx = cw / 2;
    const cy = ch / 2 + 18;

    if (d.mode === "truck" || d.mode === "slab") {
      const L = Math.max(1, d.L || d.len);
      const W = Math.max(1, d.W || d.wid);
      const H = Math.max(0.25, d.mode === "truck" ? d.H : d.thickIn / 12);

      const maxDim = Math.max(L, W);
      const sx = Math.min(cw * 0.28, 165) / maxDim;
      const dx = L * sx;
      const dy = W * sx * 0.85;
      const dz = d.mode === "slab"
        ? Math.max(16, Math.min(44, (d.thickIn || 5) * 4.2))
        : Math.max(20, Math.min(72, H * sx * 1.4));

      const iso = (x, y, z) => ({
        x: cx + (x - y) * 0.866,
        y: cy + (x + y) * 0.42 - z
      });

      const lx = dx / 2, ly = dy / 2;
      const p0 = iso(-lx, -ly, 0), p1 = iso(lx, -ly, 0), p2 = iso(lx, ly, 0), p3 = iso(-lx, ly, 0);
      const t0 = iso(-lx, -ly, dz), t1 = iso(lx, -ly, dz), t2 = iso(lx, ly, dz), t3 = iso(-lx, ly, dz);

      const fillTop = d.mode === "truck" ? d.top : "#cbd5e1";
      const fillLeft = d.mode === "truck" ? d.left : "#64748b";
      const fillRight = d.mode === "truck" ? d.right : "#475569";

      // Soft ground shadow
      ctx.fillStyle = isDark ? "rgba(0,0,0,0.45)" : "rgba(15,23,42,0.12)";
      ctx.beginPath();
      ctx.moveTo(p0.x, p0.y + 8); ctx.lineTo(p1.x, p1.y + 8);
      ctx.lineTo(p2.x, p2.y + 8); ctx.lineTo(p3.x, p3.y + 8);
      ctx.closePath(); ctx.fill();

      // Faces
      ctx.fillStyle = fillLeft;
      ctx.beginPath(); ctx.moveTo(p3.x, p3.y); ctx.lineTo(p2.x, p2.y); ctx.lineTo(t2.x, t2.y); ctx.lineTo(t3.x, t3.y); ctx.closePath(); ctx.fill();

      ctx.fillStyle = fillRight;
      ctx.beginPath(); ctx.moveTo(p1.x, p1.y); ctx.lineTo(p2.x, p2.y); ctx.lineTo(t2.x, t2.y); ctx.lineTo(t1.x, t1.y); ctx.closePath(); ctx.fill();

      ctx.fillStyle = fillTop;
      ctx.beginPath(); ctx.moveTo(t0.x, t0.y); ctx.lineTo(t1.x, t1.y); ctx.lineTo(t2.x, t2.y); ctx.lineTo(t3.x, t3.y); ctx.closePath(); ctx.fill();

      // Optional rebar mesh on slab
      if (d.mode === "slab" && d.incSteel) {
        ctx.strokeStyle = "#d97706";
        ctx.lineWidth = 1.2;
        for (let i = 1; i < 6; i++) {
          const f = -lx + (dx * i) / 6;
          const a = iso(f, -ly, dz + 0.5), b = iso(f, ly, dz + 0.5);
          ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
        }
        for (let j = 1; j < 5; j++) {
          const g = -ly + (dy * j) / 5;
          const a = iso(-lx, g, dz + 0.5), b = iso(lx, g, dz + 0.5);
          ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
        }
      }

      // Heap mound overlay when extra heap inches entered
      if (d.mode === "truck" && d.adjIn > 0) {
        const apex = iso(0, 0, dz + Math.min(20, d.adjIn * 1.4));
        ctx.fillStyle = "rgba(255,255,255,0.28)";
        ctx.beginPath();
        ctx.moveTo(t0.x, t0.y); ctx.quadraticCurveTo(apex.x, apex.y - 6, t2.x, t2.y);
        ctx.lineTo(t3.x, t3.y); ctx.closePath(); ctx.fill();
      }

      // Crisp edges
      ctx.strokeStyle = outlineColor;
      ctx.lineWidth = 1.5;
      [[p3, p2], [p2, p1], [t0, t1], [t1, t2], [t2, t3], [t3, t0], [p3, t3], [p2, t2], [p1, t1]].forEach(([a, b]) => {
        ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
      });

      // Dimension Labels
      ctx.font = "700 12px system-ui, -apple-system, sans-serif";
      ctx.textAlign = "center";
      ctx.fillStyle = textAmber;
      ctx.fillText(`L: ${fmtNum(L, 1)} ft`, (p3.x + p2.x) / 2 - 14, (p3.y + p2.y) / 2 + 18);
      ctx.fillStyle = textBlue;
      ctx.fillText(`W: ${fmtNum(W, 1)} ft`, (p2.x + p1.x) / 2 + 18, (p2.y + p1.y) / 2 + 18);
      ctx.fillStyle = textGreen;
      ctx.textAlign = "right";
      ctx.fillText(d.mode === "slab" ? `T: ${d.thickIn}"` : `H: ${fmtNum(H, 1)} ft`, t3.x - 10, (t3.y + p3.y) / 2 + 4);

      if (d.mode === "truck" && d.trips > 1) {
        ctx.textAlign = "left";
        ctx.fillStyle = textMain;
        ctx.fillText(`× ${d.trips} Trips`, 14, 24);
      }
    } else if (d.mode === "wall") {
      const ratio = d.len / d.hei;
      let rw = Math.min(cw - 120, 320);
      let rh = rw / Math.max(0.8, Math.min(ratio, 4.2));
      if (rh > 125) { rh = 125; rw = Math.min(cw - 120, rh * Math.min(ratio, 4.2)); }
      const x0 = (cw - rw) / 2;
      const y0 = (ch - rh) / 2 - 6;

      ctx.fillStyle = d.brickKey === "aac" ? "#94a3b8" : "#b91c1c";
      ctx.fillRect(x0, y0, rw, rh);

      const rows = d.brickKey === "aac" ? 6 : 9;
      const cols = d.brickKey === "aac" ? 6 : 12;
      const rH = rh / rows, cW = rw / cols;
      ctx.strokeStyle = d.brickKey === "aac" ? "rgba(15,23,42,0.5)" : "rgba(255,255,255,0.45)";
      ctx.lineWidth = 1;
      for (let r = 0; r < rows; r++) {
        const y = y0 + r * rH;
        ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(x0 + rw, y); ctx.stroke();
        const off = (r % 2) * (cW / 2);
        for (let c = 0; c <= cols; c++) {
          const x = x0 + c * cW + off;
          if (x > x0 && x < x0 + rw) {
            ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y + rH); ctx.stroke();
          }
        }
      }

      if (d.open > 0) {
        const cutRatio = Math.min(0.45, Math.max(0.12, d.open / Math.max(1, d.len * d.hei)));
        const dw = Math.max(30, rw * Math.sqrt(cutRatio) * 0.72);
        const dh = Math.max(32, rh * 0.62);
        ctx.fillStyle = bgColor;
        ctx.fillRect(x0 + rw * 0.55 - dw / 2, y0 + rh - dh, dw, dh);
        ctx.strokeStyle = outlineColor;
        ctx.lineWidth = 1.6;
        ctx.strokeRect(x0 + rw * 0.55 - dw / 2, y0 + rh - dh, dw, dh);
        ctx.fillStyle = textBlue;
        ctx.font = "700 10.5px system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(`−${d.open} ft²`, x0 + rw * 0.55, y0 + rh - dh / 2 + 4);
      }

      ctx.strokeStyle = outlineColor;
      ctx.lineWidth = 2;
      ctx.strokeRect(x0, y0, rw, rh);

      ctx.font = "700 12px system-ui, sans-serif";
      ctx.fillStyle = textMain;
      ctx.textAlign = "center";
      ctx.fillText(`Length: ${d.len} ft  •  Thickness: ${d.thickIn}"`, cw / 2, y0 + rh + 22);
      ctx.save();
      ctx.translate(x0 - 16, y0 + rh / 2);
      ctx.rotate(-Math.PI / 2);
      ctx.fillStyle = textGreen;
      ctx.fillText(`H: ${d.hei} ft`, 0, 0);
      ctx.restore();
    } else if (d.mode === "finish") {
      const ratio = d.len / d.wid;
      let rw = Math.min(cw - 140, 260);
      let rh = rw / Math.max(0.7, Math.min(ratio, 2.8));
      if (rh > 125) { rh = 125; rw = Math.min(cw - 140, rh * Math.min(ratio, 2.8)); }
      const x0 = (cw - rw) / 2;
      const y0 = (ch - rh) / 2 - 4;

      ctx.fillStyle = d.showTile ? (isDark ? "#1e293b" : "#e2e8f0") : (isDark ? "#1e1b4b" : "#eff6ff");
      ctx.fillRect(x0, y0, rw, rh);

      if (d.showTile) {
        const nx = Math.max(2, Math.min(18, Math.round(d.len / (d.tileCols || 2))));
        const ny = Math.max(2, Math.min(12, Math.round(d.wid / (d.tileRows || 2))));
        ctx.strokeStyle = isDark ? "rgba(96,165,250,0.55)" : "rgba(29,78,216,0.45)";
        ctx.lineWidth = 1;
        for (let i = 1; i < nx; i++) {
          const x = x0 + (rw * i) / nx;
          ctx.beginPath(); ctx.moveTo(x, y0); ctx.lineTo(x, y0 + rh); ctx.stroke();
        }
        for (let j = 1; j < ny; j++) {
          const y = y0 + (rh * j) / ny;
          ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(x0 + rw, y); ctx.stroke();
        }
      } else {
        ctx.fillStyle = textBlue;
        ctx.font = "700 13px system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.fillText("Wall Paint & Putty Area", cw / 2, y0 + rh / 2 + 4);
      }

      ctx.strokeStyle = outlineColor;
      ctx.lineWidth = 2;
      ctx.strokeRect(x0, y0, rw, rh);

      ctx.font = "700 12px system-ui, sans-serif";
      ctx.fillStyle = textMain;
      ctx.textAlign = "center";
      ctx.fillText(`Floor: ${d.len} ft × ${d.wid} ft = ${fmtNum(d.len * d.wid, 1)} sq.ft`, cw / 2, y0 + rh + 22);
      ctx.fillStyle = textBlue;
      ctx.fillText(`Room Height: ${d.hei} ft`, cw / 2, y0 - 9);
    }
  }

  function recalc() {
    syncPresetHighlights();
    let res;
    if (activeCalc === "truck") res = calcTruck();
    else if (activeCalc === "wall") res = calcWall();
    else if (activeCalc === "slab") res = calcSlab();
    else res = calcFinish();
    renderResult(res);
  }

  /* ---------- WHATSAPP / COPY SUMMARY ---------- */
  function buildSummaryText(res = lastResult, meta = null) {
    if (!res) return "";
    const site = meta ? (meta.site || "") : $("siteName").value.trim();
    const ref = meta ? (meta.ref || "") : $("refNote").value.trim().toUpperCase();
    const dateVal = meta ? (meta.date || localDateStr()) : ($("estDate").value || localDateStr());

    const lines = [
      `*BuildCalc Pro — ${res.title}*`,
      `_(Approximate Planning Estimate Only — Not an Official Bill or Weighbridge Slip)_`,
      `Date: ${dateVal}${site ? ` | Site: ${site}` : ""}${ref ? ` | Ref: ${ref}` : ""}`,
      `${res.dims}`,
      "------------------------"
    ];
    (res.rows || []).forEach((r) => {
      lines.push(`• ${r.item}: ${r.qty} = ${fmtINR(r.amt)}`);
    });
    lines.push("------------------------");
    lines.push(`*Estimated Total: ${fmtINR(res.grand)}*`);
    lines.push("Calculated free at https://sahilansari-ui.github.io/buildcalc/");
    return lines.join("\n");
  }

  /* ---------- LOCAL STORAGE HISTORY & DAILY DASHBOARD ---------- */
  function loadHistory() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      const arr = raw ? JSON.parse(raw) : [];
      return Array.isArray(arr) ? arr : [];
    } catch (_) {
      return [];
    }
  }

  function saveHistory(arr) {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(arr)); } catch (_) {}
    updateMiniStats(arr);
  }

  function updateMiniStats(arr = loadHistory()) {
    const today = localDateStr();
    const todayItems = arr.filter((it) => it.date === today);
    const todaySum = todayItems.reduce((s, it) => s + (Number(it.grand) || 0), 0);

    if ($("navSavedCount")) $("navSavedCount").textContent = String(arr.length);
    if ($("miniTodayDate")) $("miniTodayDate").textContent = `Today (${today})`;
    if ($("miniTodayCount")) $("miniTodayCount").textContent = String(todayItems.length);
    if ($("miniTodayValue")) $("miniTodayValue").textContent = `${fmtINR(todaySum)} total estimate`;
  }

  function renderDashboard() {
    const arr = loadHistory();
    updateMiniStats(arr);

    const today = localDateStr();
    const todayItems = arr.filter((it) => it.date === today);
    const todaySum = todayItems.reduce((s, it) => s + (Number(it.grand) || 0), 0);
    const totalSum = arr.reduce((s, it) => s + (Number(it.grand) || 0), 0);

    $("dashTodayCount").textContent = String(todayItems.length);
    $("dashTodayValue").textContent = fmtINR(todaySum);
    $("dashTotalCount").textContent = String(arr.length);
    $("dashTotalValue").textContent = fmtINR(totalSum);

    // 1. Last 7 Days Bar Chart
    const days = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const ds = localDateStr(d);
      const lbl = d.toLocaleDateString("en-IN", { day: "numeric", month: "short" });
      const val = arr.filter((it) => it.date === ds).reduce((s, it) => s + (Number(it.grand) || 0), 0);
      days.push({ ds, lbl, val, isToday: i === 0 });
    }
    const maxVal = Math.max(1, ...days.map((d) => d.val));

    $("dailyBarChart").innerHTML = days.map((d) => {
      const pct = d.val > 0 ? Math.max(6, Math.round((d.val / maxVal) * 100)) : 2;
      return `
        <div class="bar-col${d.isToday ? " today" : ""}">
          <span class="bar-val">${d.val > 0 ? fmtCompact(d.val) : "—"}</span>
          <div class="bar-track"><div class="bar-fill" style="height:${pct}%;"></div></div>
          <span class="bar-day">${escHtml(d.isToday ? "Today" : d.lbl)}</span>
        </div>
      `;
    }).join("");

    // 2. Category Breakdown
    const catTotals = { truck: 0, wall: 0, slab: 0, finish: 0 };
    const catCounts = { truck: 0, wall: 0, slab: 0, finish: 0 };
    arr.forEach((it) => {
      const k = catTotals[it.calc] !== undefined ? it.calc : "truck";
      catTotals[k] += Number(it.grand) || 0;
      catCounts[k] += 1;
    });
    const maxCat = Math.max(1, ...Object.values(catTotals));

    $("catBreakdown").innerHTML = Object.keys(CALC_LABELS).map((k) => {
      const pct = catTotals[k] > 0 ? Math.max(4, Math.round((catTotals[k] / maxCat) * 100)) : 0;
      return `
        <div class="cat-row">
          <div class="cat-meta">
            <span>${escHtml(CALC_LABELS[k])} <small style="color:var(--muted);">(${catCounts[k]})</small></span>
            <span>${fmtINR(catTotals[k])}</span>
          </div>
          <div class="cat-track"><div class="cat-fill" style="width:${pct}%;"></div></div>
        </div>
      `;
    }).join("");

    // 3. Filtered Table
    const filterType = $("dashFilterType").value;
    const filterDate = $("dashFilterDate").value;
    const query = $("dashSearch").value.trim().toLowerCase();

    const filtered = arr
      .map((item, origIdx) => ({ item, origIdx }))
      .filter(({ item }) => {
        if (filterType !== "all" && item.calc !== filterType) return false;
        if (filterDate && item.date !== filterDate) return false;
        if (query) {
          const hay = `${item.label || ""} ${item.site || ""} ${item.ref || ""} ${item.summary || ""}`.toLowerCase();
          if (!hay.includes(query)) return false;
        }
        return true;
      });

    const wrap = $("dashTableWrap");
    if (!arr.length) {
      wrap.innerHTML = `
        <div class="empty-state">
          <strong>No saved estimates yet</strong>
          <span>Go to Calculators and click "Save to Dashboard" to track daily entries here.</span>
        </div>
      `;
      return;
    }
    if (!filtered.length) {
      wrap.innerHTML = `
        <div class="empty-state">
          <strong>No entries match your filters</strong>
          <span>Try clearing the date filter or search text.</span>
        </div>
      `;
      return;
    }

    const bodyRows = filtered.map(({ item, origIdx }) => `
      <tr>
        <td style="white-space:nowrap;">${escHtml(item.date || "")}</td>
        <td><span class="type-badge">${escHtml(CALC_LABELS[item.calc] || item.calc || "Estimate")}</span></td>
        <td>
          <strong>${escHtml(item.label || "Estimate")}</strong>
          <div style="font-size:11.5px;color:var(--muted);">${escHtml(item.summary || "")}${item.ref ? ` • Ref: ${escHtml(item.ref)}` : ""}</div>
        </td>
        <td style="font-weight:800;white-space:nowrap;">${fmtINR(item.grand)}</td>
        <td style="white-space:nowrap;">
          <div style="display:flex;gap:6px;">
            <button type="button" class="btn btn-sm" data-load-idx="${origIdx}">Open</button>
            <button type="button" class="btn btn-danger btn-sm" data-del-idx="${origIdx}">Delete</button>
          </div>
        </td>
      </tr>
    `).join("");

    wrap.innerHTML = `
      <table class="data-table">
        <thead>
          <tr>
            <th>Date</th>
            <th>Calculator</th>
            <th>Site / Details</th>
            <th>Est. Total</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>${bodyRows}</tbody>
      </table>
    `;
  }

  function exportCsv() {
    const arr = loadHistory();
    if (!arr.length) {
      showToast("No saved entries to export yet.");
      return;
    }
    const safeCell = (val) => {
      let s = String(val == null ? "" : val).replace(/\r?\n/g, " ");
      if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;
      return `"${s.replace(/"/g, '""')}"`;
    };
    const header = ["Date", "Calculator", "Label", "Site/Party", "Ref/Vehicle", "Summary", "Est Total (INR)"];
    const rows = arr.map((it) => [
      it.date || "",
      CALC_LABELS[it.calc] || it.calc || "",
      it.label || "",
      it.site || "",
      it.ref || "",
      it.summary || "",
      Math.round(Number(it.grand) || 0)
    ].map(safeCell).join(","));

    const csv = "\uFEFF" + [header.map(safeCell).join(","), ...rows].join("\r\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `buildcalc-estimates-${localDateStr()}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showToast("CSV exported successfully!");
  }

  /* ---------- SNAPSHOT / RESTORE / RESET ---------- */
  const TRACKED_IDS = [
    "trLenFt", "trLenIn", "trWidFt", "trWidIn", "trHeiFt", "trHeiIn", "trMat", "trAdjIn", "trRate", "trRateUnit", "trTrips", "trExtra", "trDensity",
    "waLen", "waHei", "waThick", "waOpen", "waWaste", "waBrick", "waMix", "waRateBrick", "waRateCement", "waRateSand",
    "slLen", "slWid", "slThick", "slGrade", "slWaste", "slSteelKg", "slRateSteel", "slRateCement", "slRateSand", "slRateAgg",
    "fnType", "fnLen", "fnWid", "fnHei", "fnOpen", "fnCoats", "fnTileSize", "fnRatePaint", "fnRatePutty", "fnRateTile", "fnWaste",
    "siteName", "refNote", "estDate"
  ];
  const CHECK_IDS = ["slSteelToggle", "fnCeiling", "fnPutty"];

  function snapshotInputs() {
    const data = {};
    TRACKED_IDS.forEach((id) => { if ($(id)) data[id] = $(id).value; });
    CHECK_IDS.forEach((id) => { if ($(id)) data[id] = $(id).checked; });
    return data;
  }

  function applySnapshot(data, calcType) {
    TRACKED_IDS.forEach((id) => { if ($(id) && data[id] !== undefined) $(id).value = data[id]; });
    CHECK_IDS.forEach((id) => { if ($(id) && typeof data[id] === "boolean") $(id).checked = data[id]; });
    switchPage("calc");
    switchCalc(calcType || "truck");
  }

  function resetActiveCalculator() {
    const def = DEFAULTS[activeCalc];
    if (!def) return;
    Object.keys(def).forEach((id) => {
      const el = $(id);
      if (!el) return;
      if (el.type === "checkbox") el.checked = Boolean(def[id]);
      else el.value = String(def[id]);
    });
    recalc();
    showToast(`${CALC_LABELS[activeCalc]} reset to default values.`);
  }

  /* ---------- INIT ---------- */
  function init() {
    // Saved theme & language
    let savedTheme = "light";
    let savedLang = "en";
    try {
      savedTheme = localStorage.getItem(THEME_KEY) || "light";
      savedLang = localStorage.getItem(LANG_KEY) || "en";
    } catch (_) {}
    applyTheme(savedTheme);
    applyLanguage(savedLang);

    if ($("estDate") && !$("estDate").value) $("estDate").value = localDateStr();

    // Theme toggle
    on($("themeToggleBtn"), "click", () => {
      const cur = document.documentElement.getAttribute("data-theme");
      applyTheme(cur === "dark" ? "light" : "dark");
    });

    // Language select
    on($("langSelect"), "change", (e) => applyLanguage(e.target.value));

    // Ecosystem dropdown
    const eco = $("ecoDropdown");
    on($("ecoBtn"), "click", (e) => {
      e.stopPropagation();
      eco.classList.toggle("open");
    });
    document.addEventListener("click", () => { if (eco) eco.classList.remove("open"); });
    on(eco, "click", (e) => e.stopPropagation());

    // Page navigation tabs & shortcut links
    document.querySelectorAll(".page-tab").forEach((btn) => {
      on(btn, "click", () => switchPage(btn.getAttribute("data-page")));
    });
    document.querySelectorAll("[data-goto-page]").forEach((el) => {
      on(el, "click", (e) => {
        e.preventDefault();
        switchPage(el.getAttribute("data-goto-page"));
      });
    });

    // 4 Calculator cards
    document.querySelectorAll(".calc-card-btn").forEach((btn) => {
      on(btn, "click", () => switchCalc(btn.getAttribute("data-calc")));
    });

    // Collapsible optional card
    document.querySelectorAll("[data-toggle-panel]").forEach((head) => {
      on(head, "click", () => {
        const card = head.closest(".card");
        if (card) card.classList.toggle("collapsed");
      });
    });

    // Truck presets
    document.querySelectorAll("[data-truck-preset]").forEach((btn) => {
      on(btn, "click", () => {
        const p = TRUCK_PRESETS[btn.getAttribute("data-truck-preset")];
        if (!p) return;
        Object.keys(p).forEach((id) => { if ($(id)) $(id).value = String(p[id]); });
        recalc();
        showToast("Vehicle size filled!");
      });
    });

    // Wall presets
    document.querySelectorAll("[data-wall-preset]").forEach((btn) => {
      on(btn, "click", () => {
        const p = WALL_PRESETS[btn.getAttribute("data-wall-preset")];
        if (!p) return;
        Object.keys(p).forEach((id) => { if ($(id)) $(id).value = String(p[id]); });
        recalc();
        showToast("Wall size filled!");
      });
    });

    // Slab presets
    document.querySelectorAll("[data-slab-preset]").forEach((btn) => {
      on(btn, "click", () => {
        const p = SLAB_PRESETS[btn.getAttribute("data-slab-preset")];
        if (!p) return;
        Object.keys(p).forEach((id) => { if ($(id)) $(id).value = String(p[id]); });
        recalc();
        showToast("Slab size filled!");
      });
    });

    // Material density sync
    on($("trMat"), "change", () => {
      const m = MATERIAL_INFO[$("trMat").value];
      if (m && $("trDensity")) $("trDensity").value = String(m.density);
      recalc();
    });

    // Live calculation on any calculator input
    TRACKED_IDS.forEach((id) => {
      if (id === "trMat") return;
      const el = $(id);
      if (!el) return;
      on(el, "input", recalc);
      on(el, "change", recalc);
    });
    CHECK_IDS.forEach((id) => {
      on($(id), "change", recalc);
    });

    // Action buttons
    on($("saveEstBtn"), "click", () => {
      if (!lastResult) return;
      const arr = loadHistory();
      const site = $("siteName").value.trim();
      const ref = $("refNote").value.trim().toUpperCase();
      const dateVal = $("estDate").value || localDateStr();

      arr.unshift({
        id: Date.now(),
        calc: activeCalc,
        label: site ? `${site} (${CALC_LABELS[activeCalc]})` : lastResult.title,
        site,
        ref,
        date: dateVal,
        summary: lastResult.visualBadge,
        grand: lastResult.grand,
        snapshot: snapshotInputs()
      });
      saveHistory(arr.slice(0, 100));
      showToast("Saved to Daily Dashboard!");
    });

    on($("copyWaBtn"), "click", () => {
      const txt = buildSummaryText();
      copyTextSafe(txt);
      window.open("https://wa.me/?text=" + encodeURIComponent(txt), "_blank", "noopener");
      showToast("WhatsApp message prepared!");
    });

    on($("copyTextBtn"), "click", () => {
      copyTextSafe(buildSummaryText()).then(() => showToast("Summary text copied!"));
    });

    on($("printEstBtn"), "click", () => {
      recalc();
      window.print();
    });

    on($("resetCalcBtn"), "click", resetActiveCalculator);

    // Dashboard controls
    on($("dashFilterType"), "change", renderDashboard);
    on($("dashFilterDate"), "input", renderDashboard);
    on($("dashFilterDate"), "change", renderDashboard);
    on($("dashSearch"), "input", renderDashboard);
    on($("exportCsvBtn"), "click", exportCsv);

    on($("clearDashBtn"), "click", () => {
      if (!loadHistory().length) {
        showToast("Dashboard is already empty.");
        return;
      }
      if (confirm("Delete all saved estimates from this browser?")) {
        saveHistory([]);
        renderDashboard();
        showToast("All saved entries deleted.");
      }
    });

    on($("dashTableWrap"), "click", (e) => {
      const loadBtn = e.target.closest("[data-load-idx]");
      const delBtn = e.target.closest("[data-del-idx]");
      if (loadBtn) {
        const arr = loadHistory();
        const entry = arr[parseInt(loadBtn.getAttribute("data-load-idx"), 10)];
        if (entry && entry.snapshot) {
          applySnapshot(entry.snapshot, entry.calc);
          showToast("Saved estimate loaded!");
        }
      } else if (delBtn) {
        const arr = loadHistory();
        const idx = parseInt(delBtn.getAttribute("data-del-idx"), 10);
        if (Number.isFinite(idx) && idx >= 0 && idx < arr.length) {
          arr.splice(idx, 1);
          saveHistory(arr);
          renderDashboard();
          showToast("Entry removed.");
        }
      }
    });

    // PWA Install prompt
    window.addEventListener("beforeinstallprompt", (e) => {
      e.preventDefault();
      deferredInstallPrompt = e;
      if ($("installAppBtn")) $("installAppBtn").style.display = "inline-flex";
    });
    on($("installAppBtn"), "click", async () => {
      if (!deferredInstallPrompt) return;
      deferredInstallPrompt.prompt();
      await deferredInstallPrompt.userChoice;
      deferredInstallPrompt = null;
      if ($("installAppBtn")) $("installAppBtn").style.display = "none";
    });

    // Register & auto-update Service Worker
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("./sw.js")
        .then((reg) => { if (reg && reg.update) reg.update().catch(() => {}); })
        .catch(() => {});
    }

    // Resize redraw
    window.addEventListener("resize", () => {
      if (lastResult && activePage === "calc") drawVisual(lastResult.draw);
    });

    // Initial render
    updateMiniStats();
    recalc();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
