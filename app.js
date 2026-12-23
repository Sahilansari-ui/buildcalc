/* =========================================================
   BuildCalc Pro — Core Engine (Zero Login, Offline Ready)
   Calculators: Truck CFT/Brass | Brick Wall | Slab | Paint & Tile
   ========================================================= */
(function () {
  "use strict";

  const STORAGE_KEY = "buildcalc_pro_history_v1";
  const CFT_PER_CUM = 35.3147;
  const CFT_PER_BRASS = 100;
  const CEMENT_BAG_CUM = 0.0347; // 50kg bag ~ 0.0347 m3

  /* ---------- STATE ---------- */
  let activeCalc = "truck";
  let activeLang = "en";
  let lastResult = null;
  let deferredInstallPrompt = null;

  /* ---------- PRESETS ---------- */
  const VEHICLE_PRESETS = {
    pickup:   { lf: 7,  li: 0, wf: 4, wi: 6, hf: 1, hi: 6 },
    trolley:  { lf: 10, li: 0, wf: 6, wi: 0, hf: 2, hi: 6 },
    tipper6:  { lf: 16, li: 0, wf: 7, wi: 0, hf: 4, hi: 0 },
    dumper10: { lf: 20, li: 0, wf: 7, wi: 6, hf: 5, hi: 6 },
    hyva12:   { lf: 22, li: 0, wf: 7, wi: 6, hf: 6, hi: 6 }
  };

  const MATERIAL_INFO = {
    sand:   { label: "River Sand / Ret (RBM)", density: 1600, color: "#f59e0b", top: "#fcd34d", side: "#b45309" },
    bajri:  { label: "Crushed Bajri / Aggregate", density: 1550, color: "#64748b", top: "#94a3b8", side: "#334155" },
    dust:   { label: "Stone Dust / Grit", density: 1700, color: "#38bdf8", top: "#7dd3fc", side: "#0369a1" },
    soil:   { label: "Soil / Mitti Filling", density: 1450, color: "#92400e", top: "#b45309", side: "#451a03" },
    rubble: { label: "Boulder / Stone Rubble", density: 1800, color: "#475569", top: "#64748b", side: "#1e293b" }
  };

  const WALL_PRESETS = {
    room9: { len: 10, hei: 10, thick: "9",   open: 21 },
    part4: { len: 12, hei: 10, thick: "4.5", open: 21 },
    bound: { len: 50, hei: 6,  thick: "9",   open: 0  }
  };

  const SLAB_PRESETS = {
    small: { len: 10, wid: 12, thick: 5 },
    mid:   { len: 20, wid: 30, thick: 5 },
    big:   { len: 30, wid: 40, thick: 6 }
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
    "2x2":     { label: "2×2 ft",     area: 4,    cols: 2, rows: 2 },
    "2x4":     { label: "2×4 ft",     area: 8,    cols: 2, rows: 4 },
    "1x1":     { label: "1×1 ft",     area: 1,    cols: 1, rows: 1 },
    "1.5x1.5": { label: "1.5×1.5 ft", area: 2.25, cols: 1.5, rows: 1.5 }
  };

  /* ---------- I18N DICTIONARY (EN / HI / HINGLISH) ---------- */
  const I18N = {
    en: {
      installApp: "Install App",
      savedBtn: "Saved",
      allTools: "All Tools",
      heroTitlePre: "Smart Construction",
      heroTitlePost: "Estimator",
      heroSub: "Instant approximate calculation for Dumper/Trolley CFT & Brass, Bricks, Cement, Sand, Aggregate, Concrete Slab, Paint & Tiles — printable slip & WhatsApp ready.",
      tabTruck: "Truck / Trolley",
      tabWall: "Brick Wall",
      tabSlab: "Slab / Roof",
      tabFinish: "Paint & Tile",
      mobInput: "1. Enter Size & Rate",
      mobResult: "2. Live Result & Slip",
      truckHead: "Truck / Tractor Trolley Measurement",
      lblLength: "Length (L)",
      lblWidth: "Width (W)",
      lblHeight: "Load Height (H)",
      lblMaterial: "Material Type",
      lblAdjust: "Heap (+) / Short (-) Inches",
      lblRate: "Rate (₹)",
      lblRatePer: "Per Unit",
      lblTrips: "Trips / Loads",
      lblExtra: "Transport / Unloading (₹)",
      lblDensity: "Approx. Density (kg/m³)",
      truckHint: "Formula: 1 Brass = 100 CFT • 1 m³ = 35.3147 CFT. Actual weight varies with moisture & stone size.",
      wallHead: "Brick Wall & Mortar Estimator",
      lblWallLen: "Wall Length (ft)",
      lblWallHei: "Wall Height (ft)",
      lblWallThick: "Thickness",
      lblOpenings: "Doors/Win (sq.ft)",
      lblBrickSize: "Brick / Block Type",
      lblMortar: "Mortar Ratio",
      lblWastage: "Breakage / Wastage (%)",
      lblRateBrick: "Brick Rate (₹ / Unit)",
      lblRateCement: "Cement Rate (₹ / 50kg Bag)",
      lblRateSand: "Sand Rate (₹ / CFT)",
      slabHead: "Roof / Slab / Floor Concrete",
      lblSlabLen: "Length (ft)",
      lblSlabWid: "Width (ft)",
      lblSlabThick: "Thickness (in)",
      lblMixGrade: "Concrete Mix Ratio",
      lblWasteShort: "Wastage / Allowance (%)",
      lblAddSteel: "Include Approx. Steel / Sariya",
      lblSteelKg: "Steel Thumb Rule (kg / m³)",
      lblRateSteel: "Steel Rate (₹ / kg)",
      slabHint: "Dry volume factor 1.54 applied. Confirm structural steel design with a qualified civil engineer.",
      finishHead: "Room Paint, Putty & Floor Tile",
      lblEstMode: "Estimate Type",
      lblRoomLen: "Room Len (ft)",
      lblRoomWid: "Room Wid (ft)",
      lblRoomHei: "Height (ft)",
      lblCoats: "Paint Coats",
      lblTileSize: "Tile Size (ft)",
      siteHead: "Optional: Site / Customer / Vehicle Note",
      btnSave: "Save",
      btnPdf: "PDF / Print"
    },
    hi: {
      installApp: "ऐप इंस्टॉल करें",
      savedBtn: "सेव्ड",
      allTools: "सभी टूल्स",
      heroTitlePre: "स्मार्ट कंस्ट्रक्शन",
      heroTitlePost: "एस्टीमेटर",
      heroSub: "डंपर/ट्रॉली CFT व ब्रास, ईंट, सीमेंट, रेत, बजरी, छत कंक्रीट, पेंट और टाइल्स का तुरंत अनुमानित हिसाब — प्रिंट और व्हाट्सएप स्लिप के साथ।",
      tabTruck: "ट्रक / ट्रॉली",
      tabWall: "ईंट दीवार",
      tabSlab: "छत / स्लैब",
      tabFinish: "पेंट और टाइल",
      mobInput: "1. नाप और रेट भरें",
      mobResult: "2. रिजल्ट और स्लिप",
      truckHead: "ट्रक / ट्रैक्टर ट्रॉली नाप",
      lblLength: "लंबाई (L)",
      lblWidth: "चौड़ाई (W)",
      lblHeight: "ऊंचाई / भराई (H)",
      lblMaterial: "माल का प्रकार",
      lblAdjust: "ऊपर ढेर (+) / कम (-) इंच",
      lblRate: "रेट (₹)",
      lblRatePer: "प्रति यूनिट",
      lblTrips: "चक्कर / ट्रिप",
      lblExtra: "भाड़ा / अनलोडिंग (₹)",
      lblDensity: "अनुमानित घनत्व (kg/m³)",
      truckHint: "सूत्र: 1 ब्रास = 100 CFT • 1 m³ = 35.3147 CFT। नमी और पत्थर के साइज से असली वजन बदल सकता है।",
      wallHead: "ईंट दीवार और मसाला हिसाब",
      lblWallLen: "दीवार लंबाई (ft)",
      lblWallHei: "दीवार ऊंचाई (ft)",
      lblWallThick: "मोटाई",
      lblOpenings: "दरवाजा/खिड़की (sq.ft)",
      lblBrickSize: "ईंट / ब्लॉक प्रकार",
      lblMortar: "मसाला अनुपात",
      lblWastage: "टूट-फूट / वेस्टेज (%)",
      lblRateBrick: "ईंट रेट (₹ / पीस)",
      lblRateCement: "सीमेंट रेट (₹ / बैग)",
      lblRateSand: "रेत रेट (₹ / CFT)",
      slabHead: "छत / स्लैब / फर्श कंक्रीट",
      lblSlabLen: "लंबाई (ft)",
      lblSlabWid: "चौड़ाई (ft)",
      lblSlabThick: "मोटाई (इंच)",
      lblMixGrade: "कंक्रीट ग्रेड / अनुपात",
      lblWasteShort: "वेस्टेज (%)",
      lblAddSteel: "अनुमानित सरिया / स्टील जोड़ें",
      lblSteelKg: "सरिया अनुमान (kg / m³)",
      lblRateSteel: "सरिया रेट (₹ / kg)",
      slabHint: "ड्राई वॉल्यूम फैक्टर 1.54 लगाया गया है। असली सरिया डिजाइन सिविल इंजीनियर से कन्फर्म करें।",
      finishHead: "कमरा पेंट, पुट्टी और फर्श टाइल",
      lblEstMode: "हिसाब का प्रकार",
      lblRoomLen: "लंबाई (ft)",
      lblRoomWid: "चौड़ाई (ft)",
      lblRoomHei: "ऊंचाई (ft)",
      lblCoats: "पेंट कोट",
      lblTileSize: "टाइल साइज (ft)",
      siteHead: "वैकल्पिक: साइट / पार्टी / गाड़ी नंबर",
      btnSave: "सेव करें",
      btnPdf: "PDF / प्रिंट"
    },
    hinglish: {
      installApp: "App Install",
      savedBtn: "Saved",
      allTools: "All Tools",
      heroTitlePre: "Smart Construction",
      heroTitlePost: "Hisaab Pro",
      heroSub: "Dumper/Trolley CFT & Brass, Eent, Cement, Ret, Bajri, Chhat Concrete, Paint & Tile ka turant approx hisaab — PDF aur WhatsApp slip ready.",
      tabTruck: "Truck / Trolley",
      tabWall: "Eent Deewar",
      tabSlab: "Chhat / Slab",
      tabFinish: "Paint & Tile",
      mobInput: "1. Naap & Rate Daalo",
      mobResult: "2. Result & Slip",
      truckHead: "Truck / Tractor Trolley Naap",
      lblLength: "Lambai (L)",
      lblWidth: "Chaudai (W)",
      lblHeight: "Uchai / Load (H)",
      lblMaterial: "Maal Type",
      lblAdjust: "Heap (+) / Kam (-) Inch",
      lblRate: "Rate (₹)",
      lblRatePer: "Per Unit",
      lblTrips: "Trips / Chakkar",
      lblExtra: "Bhaada / Unloading (₹)",
      lblDensity: "Approx Density (kg/m³)",
      truckHint: "Formula: 1 Brass = 100 CFT • 1 m³ = 35.3147 CFT. Nami aur stone size se real weight upar-neeche ho sakta hai.",
      wallHead: "Eent Deewar & Masala Hisaab",
      lblWallLen: "Deewar Lambai (ft)",
      lblWallHei: "Deewar Uchai (ft)",
      lblWallThick: "Motai",
      lblOpenings: "Darwaza/Khidki (sq.ft)",
      lblBrickSize: "Eent / Block Type",
      lblMortar: "Masala Ratio",
      lblWastage: "Toot-Foot / Waste (%)",
      lblRateBrick: "Eent Rate (₹ / Unit)",
      lblRateCement: "Cement Rate (₹ / Bag)",
      lblRateSand: "Ret Rate (₹ / CFT)",
      slabHead: "Chhat / Slab / Farsh Concrete",
      lblSlabLen: "Lambai (ft)",
      lblSlabWid: "Chaudai (ft)",
      lblSlabThick: "Motai (inch)",
      lblMixGrade: "Concrete Ratio",
      lblWasteShort: "Wastage (%)",
      lblAddSteel: "Approx Sariya / Steel Jodein",
      lblSteelKg: "Sariya Rule (kg / m³)",
      lblRateSteel: "Sariya Rate (₹ / kg)",
      slabHint: "Dry volume factor 1.54 laga hai. Real chhat ka sariya civil engineer se zaroor verify karayein.",
      finishHead: "Room Paint, Putty & Floor Tile",
      lblEstMode: "Estimate Type",
      lblRoomLen: "Room Lambai (ft)",
      lblRoomWid: "Room Chaudai (ft)",
      lblRoomHei: "Uchai (ft)",
      lblCoats: "Paint Coats",
      lblTileSize: "Tile Size (ft)",
      siteHead: "Optional: Party / Site / Gaadi No.",
      btnSave: "Save",
      btnPdf: "PDF / Print"
    }
  };

  /* ---------- HELPERS ---------- */
  const $ = (id) => document.getElementById(id);
  const num = (id, fallback = 0) => {
    const el = $(id);
    if (!el) return fallback;
    const v = parseFloat(el.value);
    return Number.isFinite(v) ? v : fallback;
  };
  const escHtml = (str) =>
    String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");

  const fmtINR = (val) =>
    "₹" + Math.round(Number(val) || 0).toLocaleString("en-IN");
  const fmtNum = (val, dec = 2) =>
    (Number(val) || 0).toLocaleString("en-IN", { minimumFractionDigits: dec, maximumFractionDigits: dec });

  const localToday = () => {
    const d = new Date();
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
    clearTimeout(showToast._t);
    showToast._t = setTimeout(() => el.classList.remove("show"), 2600);
  }

  function applyLanguage(lang) {
    activeLang = I18N[lang] ? lang : "en";
    const dict = I18N[activeLang];
    document.querySelectorAll("[data-i18n]").forEach((el) => {
      const k = el.getAttribute("data-i18n");
      if (dict[k]) el.textContent = dict[k];
    });
  }

  /* ---------- CALCULATOR ENGINES ---------- */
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

    const volCftOne = L * W * H;
    const totalCft = volCftOne * trips;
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
    const dimLabel = `${fmtNum(L, 2)} ft × ${fmtNum(W, 2)} ft × ${fmtNum(H, 2)} ft${trips > 1 ? ` × ${trips} trips` : ""}`;
    const shortDim = `${lf}'${li}" × ${wf}'${wi}" × ${hf}'${hi}"${adjIn ? (adjIn > 0 ? ` (+${adjIn}")` : ` (${adjIn}")`) : ""}`;

    const rows = [
      { item: `${mat.label} (${trips} Load${trips > 1 ? "s" : ""})`, qty: `${fmtNum(totalCft, 2)} CFT (${fmtNum(totalBrass, 2)} Brass)`, rate: `₹${fmtNum(rate, 2)} / ${unitLbl}`, amt: matCost }
    ];
    if (extra > 0) {
      rows.push({ item: "Transport / Unloading Charges", qty: "Fixed", rate: "—", amt: extra });
    }

    return {
      type: "truck",
      title: "Truck / Trolley Material Load Estimate",
      visualTitle: "📐 LIVE 3D LOAD BOX PREVIEW",
      visualBadge: shortDim,
      dims: `Body Size: ${dimLabel} | Approx Weight: ~${fmtNum(approxTon, 2)} Ton (@ ${density} kg/m³)`,
      kpis: [
        { val: fmtNum(totalCft, 2), lbl: "Total CFT" },
        { val: fmtNum(totalBrass, 2), lbl: "Total Brass" },
        { val: `${fmtNum(totalCum, 2)} m³`, lbl: "Cubic Meter" },
        { val: fmtINR(grand), lbl: `Est. Cost (~${fmtNum(approxTon, 1)}T)` }
      ],
      rows,
      grand,
      note: "1 Brass = 100 CFT • 1 m³ = 35.3147 CFT. Actual weight varies with moisture content, compaction & stone grading.",
      draw: { mode: "truck", L, W, H, adjIn, top: mat.top, color: mat.color, side: mat.side, trips }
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
    const cementCum = dryMortarCum * (1 / mixSum);
    const cementBags = Math.ceil(cementCum / CEMENT_BAG_CUM);
    const sandCft = dryMortarCum * (sandPart / mixSum) * CFT_PER_CUM;

    const costBrick = totalBricks * rateBrick;
    const costCement = cementBags * rateCement;
    const costSand = sandCft * rateSand;
    const grand = costBrick + costCement + costSand;

    return {
      type: "wall",
      title: "Brick Wall & Mortar Material Estimate",
      visualTitle: "🧱 LIVE WALL ELEVATION PREVIEW",
      visualBadge: `${len} ft × ${hei} ft (${thickIn}")`,
      dims: `Gross: ${fmtNum(grossSqFt, 1)} sq.ft | Openings: -${fmtNum(open, 1)} sq.ft | Net Wall: ${fmtNum(netSqFt, 1)} sq.ft (${fmtNum(wallVolCft, 1)} CFT) | Mix 1:${sandPart}`,
      kpis: [
        { val: totalBricks.toLocaleString("en-IN"), lbl: brickKey === "aac" ? "AAC Blocks" : "Total Bricks" },
        { val: `${cementBags} Bags`, lbl: "Cement (50kg)" },
        { val: `${fmtNum(sandCft, 1)} CFT`, lbl: "Mortar Sand" },
        { val: fmtINR(grand), lbl: "Est. Cost" }
      ],
      rows: [
        { item: `${spec.label} (+${wastePct}% waste)`, qty: `${totalBricks.toLocaleString("en-IN")} Nos`, rate: `₹${fmtNum(rateBrick, 2)} / pc`, amt: costBrick },
        { item: `Cement (50kg Bags, Mix 1:${sandPart})`, qty: `${cementBags} Bags`, rate: `₹${fmtNum(rateCement, 0)} / bag`, amt: costCement },
        { item: "Sand / Ret for Mortar", qty: `${fmtNum(sandCft, 2)} CFT (${fmtNum(sandCft / 100, 2)} Brass)`, rate: `₹${fmtNum(rateSand, 2)} / CFT`, amt: costSand }
      ],
      grand,
      note: "Includes 1.33 dry mortar factor and selected wastage %. Actual consumption varies by brick brand, frog depth & mason joint thickness.",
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
      { item: "River Sand (Coarse)", qty: `${fmtNum(sandCft, 1)} CFT (${fmtNum(sandCft / 100, 2)} Brass)`, rate: `₹${fmtNum(rSand, 2)} / CFT`, amt: costSand },
      { item: "Aggregate / Bajri (10–20mm)", qty: `${fmtNum(aggCft, 1)} CFT (${fmtNum(aggCft / 100, 2)} Brass)`, rate: `₹${fmtNum(rAgg, 2)} / CFT`, amt: costAgg }
    ];
    if (incSteel) {
      rows.push({ item: `Approx. Steel / Sariya (@ ${steelKgPerCum} kg/m³)`, qty: `${fmtNum(steelKg, 0)} kg`, rate: `₹${fmtNum(rSteel, 0)} / kg`, amt: costSteel });
    }

    return {
      type: "slab",
      title: "Concrete Slab / Roof Material Estimate",
      visualTitle: "🏗️ LIVE 3D SLAB CONCRETE PREVIEW",
      visualBadge: `${len} ft × ${wid} ft × ${thickIn}" (${grade.name.split(" ")[0]})`,
      dims: `Area: ${fmtNum(areaSqFt, 1)} sq.ft | Wet Volume: ${fmtNum(wetVolCft, 1)} CFT (${fmtNum(wetVolCum, 2)} m³) | Dry Vol Factor: 1.54 + ${wastePct}%`,
      kpis: [
        { val: `${cementBags} Bags`, lbl: "Cement (50kg)" },
        { val: `${fmtNum(sandCft, 0)} CFT`, lbl: "Sand" },
        { val: `${fmtNum(aggCft, 0)} CFT`, lbl: "Bajri / Agg" },
        { val: incSteel ? `${fmtNum(steelKg, 0)} kg` : fmtINR(grand), lbl: incSteel ? "Approx Sariya" : "Est. Cost" }
      ],
      rows,
      grand,
      note: "Steel (sariya) weight is a thumb-rule approximation only. Confirm slab thickness, mix grade & bar spacing with a qualified civil engineer before casting.",
      draw: { mode: "slab", len, wid, thickIn, incSteel }
    };
  }

  function calcFinish() {
    const mode = $("fnType").value; // both | paint | tile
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

    const paintLitres = (mode === "both" || mode === "paint") ? (paintArea * coats) / 120 : 0;
    const puttyKg = (incPutty && (mode === "both" || mode === "paint")) ? Math.ceil(paintArea / 15) : 0;
    const tileReqSqFt = (mode === "both" || mode === "tile") ? floorSqFt * (1 + wastePct / 100) : 0;
    const tileCount = (mode === "both" || mode === "tile") ? Math.ceil(tileReqSqFt / tile.area) : 0;

    const costPaint = Math.ceil(paintLitres) * rPaint;
    const costPutty = puttyKg * rPutty;
    const costTile = tileReqSqFt * rTile;
    const grand = costPaint + costPutty + costTile;

    const rows = [];
    if (mode === "both" || mode === "paint") {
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
    if (mode === "both" || mode === "tile") {
      rows.push({
        item: `Floor Tiles ${tile.label} (+${wastePct}% cutting waste)`,
        qty: `${fmtNum(tileReqSqFt, 1)} sq.ft (~${tileCount} tiles)`,
        rate: `₹${fmtNum(rTile, 0)} / sq.ft`,
        amt: costTile
      });
    }

    return {
      type: "finish",
      title: "Room Paint, Putty & Floor Tile Estimate",
      visualTitle: "🎨 LIVE FLOOR & ROOM PREVIEW",
      visualBadge: `${len} ft × ${wid} ft × ${hei} ft`,
      dims: `Floor Area: ${fmtNum(floorSqFt, 1)} sq.ft | Net Wall Area: ${fmtNum(wallSqFt, 1)} sq.ft${incCeil ? ` | Ceiling: ${fmtNum(ceilSqFt, 1)} sq.ft` : ""}`,
      kpis: [
        { val: mode === "tile" ? `${fmtNum(floorSqFt, 0)} ft²` : `${Math.ceil(paintLitres)} L`, lbl: mode === "tile" ? "Floor Area" : "Paint Needed" },
        { val: (incPutty && mode !== "tile") ? `${puttyKg} kg` : "—", lbl: "Wall Putty" },
        { val: mode === "paint" ? `${fmtNum(paintArea, 0)} ft²` : `${tileCount} pcs`, lbl: mode === "paint" ? "Paint Area" : `Tiles (${tile.label})` },
        { val: fmtINR(grand), lbl: "Est. Cost" }
      ],
      rows,
      grand,
      note: "Coverage assumes smooth primed walls (~120 sq.ft/L per coat). Rough plaster or dark-to-light repainting can need extra primer & paint.",
      draw: { mode: "finish", len, wid, hei, tileCols: tile.cols, tileRows: tile.rows, showTile: mode !== "paint" }
    };
  }

  /* ---------- RENDER KPI + SLIP ---------- */
  function renderResult(res) {
    lastResult = res;

    $("visualTitle").textContent = res.visualTitle;
    $("visualBadge").textContent = res.visualBadge;

    for (let i = 0; i < 4; i++) {
      $(`kpi${i + 1}Val`).textContent = res.kpis[i].val;
      $(`kpi${i + 1}Lbl`).textContent = res.kpis[i].lbl;
    }

    const site = $("siteName").value.trim();
    const ref = $("refNote").value.trim().toUpperCase();
    const dateVal = $("estDate").value || localToday();

    const rowsHtml = res.rows
      .map(
        (r) => `
      <tr>
        <td>${escHtml(r.item)}</td>
        <td>${escHtml(r.qty)}</td>
        <td class="num">${escHtml(r.rate)}</td>
        <td class="num">${fmtINR(r.amt)}</td>
      </tr>`
      )
      .join("");

    $("estimateSheet").innerHTML = `
      <div class="est-head">
        <div class="est-brand">
          <strong>BuildCalc Pro</strong>
          <span>${escHtml(res.title)}</span>
        </div>
        <div class="est-meta">
          <div><strong>Date:</strong> ${escHtml(dateVal)}</div>
          ${site ? `<div><strong>Site/Party:</strong> ${escHtml(site)}</div>` : ""}
          ${ref ? `<div><strong>Ref/Vehicle:</strong> ${escHtml(ref)}</div>` : ""}
        </div>
      </div>

      <div class="est-dims">${escHtml(res.dims)}</div>

      <table class="est-table">
        <thead>
          <tr>
            <th>Material / Item</th>
            <th>Approx. Quantity</th>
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

      <div class="est-note">
        <strong>Note:</strong> ${escHtml(res.note)}<br/>
        Generated free at <strong>sahilansari-ui.github.io/buildcalc/</strong> (Reb ToolBox)
      </div>
    `;

    drawVisual(res.draw);
  }

  /* ---------- HIGH-DPI LIVE 3D / 2D CANVAS VISUALIZER ---------- */
  function drawVisual(d) {
    const canvas = $("visualCanvas");
    if (!canvas || !canvas.getContext) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const rect = canvas.getBoundingClientRect();
    const cw = Math.max(280, rect.width || 640);
    const ch = 210;
    canvas.width = cw * dpr;
    canvas.height = ch * dpr;
    const ctx = canvas.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // Subtle grid backdrop
    ctx.clearRect(0, 0, cw, ch);
    ctx.strokeStyle = "rgba(56, 189, 248, 0.08)";
    ctx.lineWidth = 1;
    for (let x = 0; x < cw; x += 24) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, ch); ctx.stroke();
    }
    for (let y = 0; y < ch; y += 24) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(cw, y); ctx.stroke();
    }

    const cx = cw / 2;
    const cy = ch / 2 + 16;

    if (d.mode === "truck" || d.mode === "slab") {
      const L = Math.max(1, d.L || d.len);
      const W = Math.max(1, d.W || d.wid);
      const H = Math.max(0.25, d.mode === "truck" ? d.H : d.thickIn / 12);

      // Isometric scale fitted nicely
      const maxDim = Math.max(L, W);
      const sx = Math.min(cw * 0.28, 175) / maxDim;
      const dx = L * sx;
      const dy = W * sx * 0.85;
      const dz = d.mode === "slab"
        ? Math.max(16, Math.min(48, (d.thickIn || 5) * 4.5))
        : Math.max(18, Math.min(72, H * sx * 1.4));

      const iso = (x, y, z) => ({
        x: cx + (x - y) * 0.866,
        y: cy + (x + y) * 0.42 - z
      });

      const lx = dx / 2, ly = dy / 2;
      const p0 = iso(-lx, -ly, 0);
      const p1 = iso(lx, -ly, 0);
      const p2 = iso(lx, ly, 0);
      const p3 = iso(-lx, ly, 0);

      const t0 = iso(-lx, -ly, dz);
      const t1 = iso(lx, -ly, dz);
      const t2 = iso(lx, ly, dz);
      const t3 = iso(-lx, ly, dz);

      const fillTop = d.mode === "truck" ? d.top : "#94a3b8";
      const fillLeft = d.mode === "truck" ? d.color : "#475569";
      const fillRight = d.mode === "truck" ? d.side : "#334155";

      // Drop shadow
      ctx.fillStyle = "rgba(0,0,0,0.45)";
      ctx.beginPath();
      ctx.moveTo(p0.x, p0.y + 8); ctx.lineTo(p1.x, p1.y + 8);
      ctx.lineTo(p2.x, p2.y + 8); ctx.lineTo(p3.x, p3.y + 8);
      ctx.closePath(); ctx.fill();

      // Left face
      ctx.fillStyle = fillLeft;
      ctx.beginPath(); ctx.moveTo(p3.x, p3.y); ctx.lineTo(p2.x, p2.y); ctx.lineTo(t2.x, t2.y); ctx.lineTo(t3.x, t3.y); ctx.closePath(); ctx.fill();

      // Right face
      ctx.fillStyle = fillRight;
      ctx.beginPath(); ctx.moveTo(p1.x, p1.y); ctx.lineTo(p2.x, p2.y); ctx.lineTo(t2.x, t2.y); ctx.lineTo(t1.x, t1.y); ctx.closePath(); ctx.fill();

      // Top face
      ctx.fillStyle = fillTop;
      ctx.beginPath(); ctx.moveTo(t0.x, t0.y); ctx.lineTo(t1.x, t1.y); ctx.lineTo(t2.x, t2.y); ctx.lineTo(t3.x, t3.y); ctx.closePath(); ctx.fill();

      // Optional steel rebar grid on slab top
      if (d.mode === "slab" && d.incSteel) {
        ctx.strokeStyle = "rgba(251, 191, 36, 0.72)";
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

      // Heap mound arc for truck
      if (d.mode === "truck" && d.adjIn > 0) {
        const apex = iso(0, 0, dz + Math.min(20, d.adjIn * 1.4));
        ctx.fillStyle = "rgba(255,255,255,0.16)";
        ctx.beginPath();
        ctx.moveTo(t0.x, t0.y); ctx.quadraticCurveTo(apex.x, apex.y - 6, t2.x, t2.y);
        ctx.lineTo(t3.x, t3.y); ctx.closePath(); ctx.fill();
      }

      // Neon Wireframe outline
      ctx.strokeStyle = "#38bdf8";
      ctx.lineWidth = 1.4;
      [[p3, p2], [p2, p1], [t0, t1], [t1, t2], [t2, t3], [t3, t0], [p3, t3], [p2, t2], [p1, t1]].forEach(([a, b]) => {
        ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
      });

      // Dimension Labels
      ctx.font = "700 11px ui-monospace, Consolas, monospace";
      ctx.fillStyle = "#fde68a";
      ctx.textAlign = "center";
      ctx.fillText(`L: ${fmtNum(L, 1)} ft`, (p3.x + p2.x) / 2 - 12, (p3.y + p2.y) / 2 + 16);
      ctx.fillStyle = "#7dd3fc";
      ctx.fillText(`W: ${fmtNum(W, 1)} ft`, (p2.x + p1.x) / 2 + 16, (p2.y + p1.y) / 2 + 16);
      ctx.fillStyle = "#86efac";
      ctx.textAlign = "right";
      const hTxt = d.mode === "slab" ? `T: ${d.thickIn}"` : `H: ${fmtNum(H, 1)} ft`;
      ctx.fillText(hTxt, t3.x - 10, (t3.y + p3.y) / 2 + 4);
      if (d.mode === "truck" && d.trips > 1) {
        ctx.textAlign = "left";
        ctx.fillStyle = "#fbbf24";
        ctx.fillText(`× ${d.trips} TRIPS`, 14, 24);
      }
    } else if (d.mode === "wall") {
      const ratio = d.len / d.hei;
      let rw = Math.min(cw - 120, 320);
      let rh = rw / Math.max(0.8, Math.min(ratio, 4.5));
      if (rh > 125) { rh = 125; rw = Math.min(cw - 120, rh * Math.min(ratio, 4.5)); }
      const x0 = (cw - rw) / 2;
      const y0 = (ch - rh) / 2 - 4;

      // Wall base
      ctx.fillStyle = d.brickKey === "aac" ? "#94a3b8" : "#991b1b";
      ctx.fillRect(x0, y0, rw, rh);

      // Brick / Block pattern
      const rows = d.brickKey === "aac" ? 6 : 10;
      const cols = d.brickKey === "aac" ? 6 : 12;
      const rH = rh / rows, cW = rw / cols;
      ctx.strokeStyle = d.brickKey === "aac" ? "rgba(15,23,42,0.55)" : "rgba(226,232,240,0.4)";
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

      // Cutout preview if openings > 0
      if (d.open > 0) {
        const cutRatio = Math.min(0.45, Math.max(0.12, d.open / Math.max(1, d.len * d.hei)));
        const dw = Math.max(24, rw * Math.sqrt(cutRatio) * 0.72);
        const dh = Math.max(28, rh * 0.62);
        ctx.fillStyle = "#060914";
        ctx.fillRect(x0 + rw * 0.55 - dw / 2, y0 + rh - dh, dw, dh);
        ctx.strokeStyle = "#38bdf8";
        ctx.lineWidth = 1.5;
        ctx.strokeRect(x0 + rw * 0.55 - dw / 2, y0 + rh - dh, dw, dh);
        ctx.fillStyle = "#7dd3fc";
        ctx.font = "700 9.5px ui-monospace, Consolas, monospace";
        ctx.textAlign = "center";
        ctx.fillText(`-${d.open} ft²`, x0 + rw * 0.55, y0 + rh - dh / 2 + 3);
      }

      ctx.strokeStyle = "#38bdf8";
      ctx.lineWidth = 2;
      ctx.strokeRect(x0, y0, rw, rh);

      ctx.font = "700 11px ui-monospace, Consolas, monospace";
      ctx.fillStyle = "#fde68a";
      ctx.textAlign = "center";
      ctx.fillText(`Length: ${d.len} ft  •  Thickness: ${d.thickIn}"`, cw / 2, y0 + rh + 20);
      ctx.save();
      ctx.translate(x0 - 16, y0 + rh / 2);
      ctx.rotate(-Math.PI / 2);
      ctx.fillStyle = "#86efac";
      ctx.fillText(`H: ${d.hei} ft`, 0, 0);
      ctx.restore();
    } else if (d.mode === "finish") {
      // Floor grid + walls info
      const ratio = d.len / d.wid;
      let rw = Math.min(cw - 140, 260);
      let rh = rw / Math.max(0.7, Math.min(ratio, 2.8));
      if (rh > 125) { rh = 125; rw = Math.min(cw - 140, rh * Math.min(ratio, 2.8)); }
      const x0 = (cw - rw) / 2;
      const y0 = (ch - rh) / 2 - 4;

      ctx.fillStyle = d.showTile ? "#1e293b" : "#1e1b4b";
      ctx.fillRect(x0, y0, rw, rh);

      if (d.showTile) {
        const nx = Math.max(2, Math.min(18, Math.round(d.len / (d.tileCols || 2))));
        const ny = Math.max(2, Math.min(12, Math.round(d.wid / (d.tileRows || 2))));
        ctx.strokeStyle = "rgba(56, 189, 248, 0.55)";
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
        ctx.fillStyle = "#c084fc";
        ctx.font = "700 13px ui-monospace, Consolas, monospace";
        ctx.textAlign = "center";
        ctx.fillText("PAINT & PUTTY PLAN", cw / 2, y0 + rh / 2 + 4);
      }

      ctx.strokeStyle = "#34d399";
      ctx.lineWidth = 2;
      ctx.strokeRect(x0, y0, rw, rh);

      ctx.font = "700 11px ui-monospace, Consolas, monospace";
      ctx.fillStyle = "#fde68a";
      ctx.textAlign = "center";
      ctx.fillText(`Floor: ${d.len} ft × ${d.wid} ft = ${fmtNum(d.len * d.wid, 1)} sq.ft`, cw / 2, y0 + rh + 20);
      ctx.fillStyle = "#7dd3fc";
      ctx.fillText(`Room Height: ${d.hei} ft`, cw / 2, y0 - 8);
    }
  }

  function recalc() {
    let res;
    if (activeCalc === "truck") res = calcTruck();
    else if (activeCalc === "wall") res = calcWall();
    else if (activeCalc === "slab") res = calcSlab();
    else res = calcFinish();
    renderResult(res);
  }

  /* ---------- WHATSAPP SHARE TEXT ---------- */
  function buildWhatsAppText() {
    if (!lastResult) return "";
    const site = $("siteName").value.trim();
    const ref = $("refNote").value.trim().toUpperCase();
    const dateVal = $("estDate").value || localToday();
    const lines = [
      `*BuildCalc Pro — ${lastResult.title}*`,
      `Date: ${dateVal}${site ? ` | Site: ${site}` : ""}${ref ? ` | Ref: ${ref}` : ""}`,
      `${lastResult.dims}`,
      "------------------------"
    ];
    lastResult.rows.forEach((r) => {
      lines.push(`• ${r.item}: ${r.qty} = ${fmtINR(r.amt)}`);
    });
    lines.push("------------------------");
    lines.push(`*Estimated Total: ${fmtINR(lastResult.grand)}*`);
    lines.push(`_(Approx. estimate — ${lastResult.note})_`);
    lines.push("Free tool: https://sahilansari-ui.github.io/buildcalc/");
    return lines.join("\n");
  }

  /* ---------- LOCAL HISTORY (SAVE / LOAD / DELETE) ---------- */
  function loadHistory() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      const arr = raw ? JSON.parse(raw) : [];
      return Array.isArray(arr) ? arr : [];
    } catch {
      return [];
    }
  }
  function saveHistory(arr) {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(arr)); } catch {}
    $("historyCount").textContent = String(arr.length);
  }
  function renderHistory() {
    const arr = loadHistory();
    $("historyCount").textContent = String(arr.length);
    const list = $("historyList");
    if (!arr.length) {
      list.innerHTML = `<div class="hint-box" style="text-align:center;">No saved estimates yet. Click "Save" to keep calculations privately on this device.</div>`;
      return;
    }
    list.innerHTML = arr
      .map(
        (item, idx) => `
      <div class="history-item">
        <div>
          <strong>${escHtml(item.label)}</strong>
          <small>${escHtml(item.date)} • ${escHtml(item.summary)} • ${fmtINR(item.grand)}</small>
        </div>
        <div style="display:flex;gap:6px;">
          <button type="button" class="btn btn-primary btn-sm" data-load-idx="${idx}">Load</button>
          <button type="button" class="btn btn-danger btn-sm" data-del-idx="${idx}">&times;</button>
        </div>
      </div>`
      )
      .join("");
  }

  /* ---------- SNAPSHOT / RESTORE FORM ---------- */
  const TRACKED_IDS = [
    "trLenFt", "trLenIn", "trWidFt", "trWidIn", "trHeiFt", "trHeiIn", "trMat", "trAdjIn", "trRate", "trRateUnit", "trTrips", "trExtra", "trDensity",
    "waLen", "waHei", "waThick", "waOpen", "waBrick", "waMix", "waWaste", "waRateBrick", "waRateCement", "waRateSand",
    "slLen", "slWid", "slThick", "slGrade", "slWaste", "slSteelKg", "slRateSteel", "slRateCement", "slRateSand", "slRateAgg",
    "fnType", "fnLen", "fnWid", "fnHei", "fnOpen", "fnCoats", "fnTileSize", "fnRatePaint", "fnRatePutty", "fnRateTile", "fnWaste",
    "siteName", "refNote", "estDate"
  ];
  const CHECK_IDS = ["slSteelToggle", "fnCeiling", "fnPutty"];

  function snapshotInputs() {
    const data = {};
    TRACKED_IDS.forEach((id) => { const el = $(id); if (el) data[id] = el.value; });
    CHECK_IDS.forEach((id) => { const el = $(id); if (el) data[id] = el.checked; });
    return data;
  }
  function applySnapshot(data, calcType) {
    TRACKED_IDS.forEach((id) => { if ($(id) && data[id] !== undefined) $(id).value = data[id]; });
    CHECK_IDS.forEach((id) => { if ($(id) && typeof data[id] === "boolean") $(id).checked = data[id]; });
    switchCalcTab(calcType || "truck");
    recalc();
  }

  function switchCalcTab(name) {
    activeCalc = name;
    document.querySelectorAll(".calc-tab").forEach((b) => {
      b.classList.toggle("active", b.getAttribute("data-calc") === name);
    });
    document.querySelectorAll(".calc-pane").forEach((p) => {
      p.classList.toggle("active", p.id === `pane-${name}`);
    });
    recalc();
  }

  /* ---------- INIT EVENTS ---------- */
  function init() {
    if ($("estDate")) $("estDate").value = localToday();

    // Language switch
    $("langSelect").addEventListener("change", (e) => applyLanguage(e.target.value));

    // Ecosystem dropdown
    const eco = $("ecoDropdown");
    $("ecoBtn").addEventListener("click", (e) => {
      e.stopPropagation();
      eco.classList.toggle("open");
    });
    document.addEventListener("click", () => eco.classList.remove("open"));
    eco.addEventListener("click", (e) => e.stopPropagation());

    // Calc tabs
    document.querySelectorAll(".calc-tab").forEach((btn) => {
      btn.addEventListener("click", () => switchCalcTab(btn.getAttribute("data-calc")));
    });

    // Mobile view switch
    document.querySelectorAll(".mob-tab").forEach((btn) => {
      btn.addEventListener("click", () => {
        const view = btn.getAttribute("data-view");
        document.querySelectorAll(".mob-tab").forEach((b) => b.classList.toggle("active", b === btn));
        document.body.classList.toggle("mob-view-input", view === "input");
        document.body.classList.toggle("mob-view-result", view === "result");
        if (view === "result") recalc();
      });
    });

    // Collapsible panels
    document.querySelectorAll("[data-toggle-panel]").forEach((head) => {
      head.addEventListener("click", () => head.closest(".panel").classList.toggle("collapsed"));
    });

    // Vehicle presets
    document.querySelectorAll("[data-preset]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const p = VEHICLE_PRESETS[btn.getAttribute("data-preset")];
        if (!p) return;
        $("trLenFt").value = p.lf; $("trLenIn").value = p.li;
        $("trWidFt").value = p.wf; $("trWidIn").value = p.wi;
        $("trHeiFt").value = p.hf; $("trHeiIn").value = p.hi;
        document.querySelectorAll("[data-preset]").forEach((b) => b.classList.toggle("active", b === btn));
        recalc();
      });
    });

    // Material density sync
    $("trMat").addEventListener("change", () => {
      const m = MATERIAL_INFO[$("trMat").value];
      if (m) $("trDensity").value = m.density;
      recalc();
    });

    // Wall presets
    document.querySelectorAll("[data-wall]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const p = WALL_PRESETS[btn.getAttribute("data-wall")];
        if (!p) return;
        $("waLen").value = p.len; $("waHei").value = p.hei;
        $("waThick").value = p.thick; $("waOpen").value = p.open;
        recalc();
      });
    });

    // Slab presets
    document.querySelectorAll("[data-slab]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const p = SLAB_PRESETS[btn.getAttribute("data-slab")];
        if (!p) return;
        $("slLen").value = p.len; $("slWid").value = p.wid; $("slThick").value = p.thick;
        recalc();
      });
    });

    // All inputs live recalc
    document.querySelectorAll("input, select").forEach((el) => {
      if (el.id === "langSelect" || el.id === "trMat") return;
      el.addEventListener("input", recalc);
      el.addEventListener("change", recalc);
    });

    // Print / PDF
    $("printEstBtn").addEventListener("click", () => {
      recalc();
      window.print();
    });

    // WhatsApp share
    $("copyWaBtn").addEventListener("click", () => {
      const txt = buildWhatsAppText();
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(txt).catch(() => {});
      }
      window.open("https://wa.me/?text=" + encodeURIComponent(txt), "_blank", "noopener");
      showToast("WhatsApp slip ready & copied!");
    });

    // Save estimate
    $("saveEstBtn").addEventListener("click", () => {
      if (!lastResult) return;
      const arr = loadHistory();
      const site = $("siteName").value.trim();
      arr.unshift({
        id: Date.now(),
        calc: activeCalc,
        label: site ? `${site} (${lastResult.type.toUpperCase()})` : `${lastResult.title}`,
        date: $("estDate").value || localToday(),
        summary: lastResult.visualBadge,
        grand: lastResult.grand,
        snapshot: snapshotInputs()
      });
      saveHistory(arr.slice(0, 30));
      renderHistory();
      showToast("Saved privately on this device!");
    });

    // History modal
    const modal = $("historyModal");
    $("historyBtn").addEventListener("click", () => { renderHistory(); modal.classList.add("open"); });
    $("closeHistoryBtn").addEventListener("click", () => modal.classList.remove("open"));
    modal.addEventListener("click", (e) => { if (e.target === modal) modal.classList.remove("open"); });

    $("clearHistoryBtn").addEventListener("click", () => {
      if (!loadHistory().length) return;
      if (confirm("Delete all saved estimates from this device?")) {
        saveHistory([]);
        renderHistory();
        showToast("History cleared");
      }
    });

    $("historyList").addEventListener("click", (e) => {
      const loadBtn = e.target.closest("[data-load-idx]");
      const delBtn = e.target.closest("[data-del-idx]");
      if (loadBtn) {
        const arr = loadHistory();
        const item = arr[parseInt(loadBtn.getAttribute("data-load-idx"), 10)];
        if (item && item.snapshot) {
          applySnapshot(item.snapshot, item.calc);
          modal.classList.remove("open");
          showToast("Estimate loaded!");
        }
      } else if (delBtn) {
        const arr = loadHistory();
        arr.splice(parseInt(delBtn.getAttribute("data-del-idx"), 10), 1);
        saveHistory(arr);
        renderHistory();
      }
    });

    // PWA Install button
    window.addEventListener("beforeinstallprompt", (e) => {
      e.preventDefault();
      deferredInstallPrompt = e;
      $("installAppBtn").style.display = "inline-flex";
    });
    $("installAppBtn").addEventListener("click", async () => {
      if (!deferredInstallPrompt) return;
      deferredInstallPrompt.prompt();
      await deferredInstallPrompt.userChoice;
      deferredInstallPrompt = null;
      $("installAppBtn").style.display = "none";
    });

    // Register Service Worker
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("./sw.js").catch(() => {});
    }

    // Resize redraw
    window.addEventListener("resize", () => { if (lastResult) drawVisual(lastResult.draw); });

    // Initial render
    $("historyCount").textContent = String(loadHistory().length);
    recalc();
  }

  document.addEventListener("DOMContentLoaded", init);
})();
