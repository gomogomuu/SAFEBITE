/* =========================================================
   SafeBite — demo UI logic
   ---------------------------------------------------------
   ANALISIS MASIH MODE DEMO (hasil contoh, tanpa server).
   Untuk memakai API sungguhan:
   1. Isi API_ENDPOINT.
   2. API menerima POST multipart field "image".
   3. Balasan JSON:
      {
        "dish": "Nama makanan", "confidence": 93, "score": 32,
        "summary": "...",
        "allergens": [{ "name": "Seafood", "level": "Tinggi", "emoji": "🦐", "note": "..." }],
        "ingredients": ["nasi", "udang"]
      }
   Level: "Tinggi" | "Sedang" | "Rendah". Skor 0-100 (tinggi = aman).
   ========================================================= */

const API_ENDPOINT = null; // contoh: "https://api.contoh.com/analyze"

const MAX_BYTES = 10 * 1024 * 1024;
const STORAGE_KEY = "safebite.allergies";
const DEMO_DELAY = 560;

const $ = (id) => document.getElementById(id);

const scanScreen = $("scanScreen");
const cameraBtn = $("cameraBtn");
const galleryBtn = $("galleryBtn");
const demoBtn = $("demoBtn");
const cameraInput = $("cameraInput");
const galleryInput = $("galleryInput");

const analyzing = $("analyzing");
const analyzingImg = $("analyzingImg");
const analyzingStep = $("analyzingStep");
const progressFill = $("progressFill");

const resultSheet = $("resultSheet");
const resultBackdrop = $("resultBackdrop");
const resultClose = $("resultClose");
const scanAgainBtn = $("scanAgainBtn");
const resultScroll = $("resultScroll");
const resultImg = $("resultImg");
const resultTitle = $("resultTitle");
const resultConfidence = $("resultConfidence");
const resultBody = $("resultBody");

const allergyBtn = $("allergyBtn");
const allergySheet = $("allergySheet");
const allergyBackdrop = $("allergyBackdrop");
const allergyClose = $("allergyClose");
const allergyOptionsEl = $("allergyOptions");
const allergySaveBtn = $("allergySaveBtn");
const allergyCount = $("allergyCount");

const toastEl = $("toast");

/* ================= Data demo ================= */
const ALLERGY_OPTIONS = [
  { name: "Susu", emoji: "🥛" },
  { name: "Telur", emoji: "🥚" },
  { name: "Gluten", emoji: "🌾" },
  { name: "Kacang", emoji: "🥜" },
  { name: "Seafood", emoji: "🦐" },
  { name: "Kedelai", emoji: "🫘" },
  { name: "Wijen", emoji: "🌰" }
];

const SCENARIOS = [
  {
    dish: "Nasi Goreng Seafood",
    confidence: 93,
    score: 32,
    summary: "Nasi goreng dengan udang, telur, dan kecap manis.",
    allergens: [
      { name: "Seafood", level: "Tinggi", emoji: "🦐", note: "Potongan udang terlihat di atas nasi." },
      { name: "Telur", level: "Sedang", emoji: "🥚", note: "Ada telur mata sapi di sisi piring." },
      { name: "Kedelai", level: "Sedang", emoji: "🫘", note: "Kecap dan saus berbahan dasar kedelai." },
      { name: "Gluten", level: "Rendah", emoji: "🌾", note: "Kecap manis bisa mengandung gandum." }
    ],
    ingredients: ["nasi", "udang", "telur", "kecap manis", "daun bawang", "cabai", "mentimun"]
  },
  {
    dish: "Sandwich Ayam Panggang",
    confidence: 91,
    score: 45,
    summary: "Roti lapis dengan ayam panggang, keju, dan saus.",
    allergens: [
      { name: "Gluten", level: "Tinggi", emoji: "🌾", note: "Roti gandum sebagai bahan utama." },
      { name: "Susu", level: "Sedang", emoji: "🧀", note: "Keju meleleh di dalam sandwich." },
      { name: "Telur", level: "Sedang", emoji: "🥚", note: "Mayones pada saus biasanya berbahan telur." },
      { name: "Wijen", level: "Rendah", emoji: "🌰", note: "Biji wijen terlihat di permukaan roti." }
    ],
    ingredients: ["roti gandum", "ayam panggang", "keju", "selada", "tomat", "mayones", "wijen"]
  },
  {
    dish: "Kue Cokelat",
    confidence: 95,
    score: 26,
    summary: "Kue cokelat dengan krim, mentega, dan tepung terigu.",
    allergens: [
      { name: "Susu", level: "Tinggi", emoji: "🥛", note: "Krim dan mentega adalah bahan utama." },
      { name: "Telur", level: "Tinggi", emoji: "🥚", note: "Adonan kue umumnya memakai telur." },
      { name: "Gluten", level: "Tinggi", emoji: "🌾", note: "Tepung terigu mengandung gluten." },
      { name: "Kacang", level: "Sedang", emoji: "🥜", note: "Berisiko jejak kacang dari dapur." }
    ],
    ingredients: ["tepung terigu", "cokelat", "mentega", "telur", "gula", "krim", "vanila"]
  },
  {
    dish: "Salad Buah & Yogurt",
    confidence: 90,
    score: 76,
    summary: "Potongan buah segar dengan saus yogurt dan topping almond.",
    allergens: [
      { name: "Susu", level: "Sedang", emoji: "🥛", note: "Saus yogurt berbahan dasar susu." },
      { name: "Kacang", level: "Rendah", emoji: "🥜", note: "Topping almond ada di permukaan." }
    ],
    ingredients: ["apel", "pisang", "stroberi", "anggur", "yogurt", "madu", "almond"]
  }
];

const SAMPLES = [
  { src: "assets/sample-nasi-goreng.svg", scenario: 0 },
  { src: "assets/sample-sandwich.svg", scenario: 1 },
  { src: "assets/sample-cake.svg", scenario: 2 },
  { src: "assets/sample-salad.svg", scenario: 3 }
];

/* ================= State ================= */
let currentPhotoUrl = null;
let isAnalyzing = false;
let scanToken = 0;
let sampleIndex = 0;
let selectedAllergies = loadAllergies();
let draftAllergies = new Set(selectedAllergies);
const hideTimers = new WeakMap();
let toastTimer = null;

/* ================= Helpers ================= */
function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function formatBytes(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function severityRank(level) {
  if (level === "Tinggi") return 0;
  if (level === "Sedang") return 1;
  return 2;
}

function loadAllergies() {
  try {
    const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
    if (!Array.isArray(raw)) return new Set();
    return new Set(raw.filter((name) => ALLERGY_OPTIONS.some((o) => o.name === name)));
  } catch {
    return new Set();
  }
}

function persistAllergies() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify([...selectedAllergies]));
  } catch {
    /* localStorage bisa diblokir di mode privat — abaikan. */
  }
  updateAllergyBadge();
}

function updateAllergyBadge() {
  const total = selectedAllergies.size;
  allergyCount.textContent = String(total);
  allergyCount.hidden = total === 0;
}

function toast(message) {
  window.clearTimeout(toastTimer);
  toastEl.textContent = message;
  toastEl.hidden = false;
  void toastEl.offsetHeight;
  toastEl.classList.add("show");
  toastTimer = window.setTimeout(() => {
    toastEl.classList.remove("show");
    window.setTimeout(() => { toastEl.hidden = true; }, 250);
  }, 2200);
}

/* ================= Sheets ================= */
function openSheet(sheet, backdrop, focusEl) {
  const pending = hideTimers.get(sheet);
  if (pending) {
    window.clearTimeout(pending);
    hideTimers.delete(sheet);
  }
  sheet.hidden = false;
  backdrop.hidden = false;
  void sheet.offsetHeight;
  requestAnimationFrame(() => {
    sheet.classList.add("open");
    backdrop.classList.add("show");
  });
  if (focusEl) {
    window.setTimeout(() => focusEl.focus({ preventScroll: true }), 380);
  }
}

function closeSheet(sheet, backdrop) {
  sheet.classList.remove("open");
  backdrop.classList.remove("show");
  const timer = window.setTimeout(() => {
    sheet.hidden = true;
    backdrop.hidden = true;
  }, 380);
  hideTimers.set(sheet, timer);
}

/* ================= Result rendering ================= */
function scoreInfo(score) {
  if (score >= 70) return { tone: "safe", label: "Cukup aman", desc: "Tidak banyak bahan berisiko pada foto ini." };
  if (score >= 40) return { tone: "warn", label: "Perlu hati-hati", desc: "Ada beberapa bahan yang perlu kamu cek." };
  return { tone: "danger", label: "Risiko tinggi", desc: "Beberapa bahan berisiko terdeteksi di makanan ini." };
}

function buildVerdict(allergens, personalHits) {
  const high = allergens.filter((a) => a.level === "Tinggi");
  const medium = allergens.filter((a) => a.level === "Sedang");

  if (personalHits.length) {
    const names = personalHits.map((a) => a.name).join(", ");
    return {
      tone: "danger",
      icon: "⚠️",
      text: `Mengandung alergen pilihanmu: <strong>${escapeHtml(names)}</strong>. Sebaiknya hindari makanan ini.`
    };
  }
  if (high.length) {
    return {
      tone: "danger",
      icon: "⚠️",
      text: `Mengandung <strong>${high.length} alergen risiko tinggi</strong>${medium.length ? ` dan ${medium.length} risiko sedang` : ""}. Hindari jika kamu sensitif terhadap bahan tersebut.`
    };
  }
  if (medium.length) {
    return {
      tone: "warn",
      icon: "🔎",
      text: `Ada <strong>${medium.length} alergen risiko sedang</strong>. Periksa komposisi sebelum mengonsumsi.`
    };
  }
  return {
    tone: "safe",
    icon: "✅",
    text: "Tidak ada alergen risiko tinggi yang terdeteksi dari foto ini."
  };
}

function renderResult(scenario, photoSrc) {
  const score = Math.max(0, Math.min(100, Number(scenario.score) || 0));
  const info = scoreInfo(score);
  const allergens = (Array.isArray(scenario.allergens) ? scenario.allergens : [])
    .slice()
    .sort((a, b) => {
      const aMine = selectedAllergies.has(a.name) ? 0 : 1;
      const bMine = selectedAllergies.has(b.name) ? 0 : 1;
      return aMine - bMine || severityRank(a.level) - severityRank(b.level);
    });
  const personalHits = allergens.filter((a) => selectedAllergies.has(a.name));
  const verdict = buildVerdict(allergens, personalHits);
  const ingredients = Array.isArray(scenario.ingredients) ? scenario.ingredients : [];

  const allergenCards = allergens
    .map((item) => {
      const level = ["Tinggi", "Sedang", "Rendah"].includes(item.level) ? item.level : "Rendah";
      const mine = selectedAllergies.has(item.name);
      return `
        <div class="allergen${mine ? " mine" : ""}" data-level="${level}">
          <span class="allergen-emoji" aria-hidden="true">${escapeHtml(item.emoji || "•")}</span>
          <div class="allergen-info">
            <div class="allergen-row">
              <span class="allergen-name">
                ${escapeHtml(item.name)}
                ${mine ? '<span class="mine-tag">Alergenmu</span>' : ""}
              </span>
              <span class="level" data-level="${level}">${level}</span>
            </div>
            <p class="allergen-note">${escapeHtml(item.note || "")}</p>
          </div>
        </div>`;
    })
    .join("");

  const chips = ingredients
    .map((item) => `<span class="chip">${escapeHtml(item)}</span>`)
    .join("");

  const personalLine = personalHits.length
    ? "Alergen pilihanmu sudah ditandai di daftar."
    : 'Atur menu "Alergi saya" agar hasil lebih personal.';

  resultImg.src = photoSrc;
  resultImg.alt = `Foto ${scenario.dish}`;
  resultConfidence.textContent = `Keyakinan ${Math.max(0, Math.min(100, Number(scenario.confidence) || 0))}%`;
  resultTitle.textContent = scenario.dish;

  resultBody.innerHTML = `
    <div class="result-score">
      <div class="score-ring" style="--p:${score}; --c: var(--${info.tone})" role="img" aria-label="Skor aman ${score} dari 100">
        <div>
          <span class="score-value">${score}</span>
          <span class="score-unit">/ 100</span>
        </div>
      </div>
      <div class="score-copy">
        <p class="score-label">Skor aman</p>
        <p class="score-verdict">${info.label}</p>
        <p class="score-desc">${info.desc}</p>
      </div>
    </div>

    <div class="verdict ${verdict.tone}">
      <span aria-hidden="true">${verdict.icon}</span>
      <span>${verdict.text}</span>
    </div>

    <div class="result-section">
      <h3 class="result-section-title">Alergen terdeteksi <em>${allergens.length} bahan</em></h3>
      <div class="allergen-list">${allergenCards}</div>
    </div>

    <div class="result-section">
      <h3 class="result-section-title">Bahan yang terlihat</h3>
      <div class="chips">${chips}</div>
    </div>

    <p class="result-disclaimer">
      ${escapeHtml(personalLine)}<br />
      Hasil ini contoh untuk demo dan bukan diagnosis medis. Selalu cek label kemasan
      atau tanyakan ke penyaji sebelum makan.
    </p>
  `;

  resultScroll.scrollTop = 0;
}

/* ================= Analysis flow ================= */
async function runAnalysis(photoSrc, scenarioIndex) {
  if (isAnalyzing) return;
  isAnalyzing = true;

  analyzingImg.src = photoSrc;
  analyzingStep.textContent = "Mendeteksi bahan makanan…";
  progressFill.style.width = "0%";
  analyzing.hidden = false;

  const steps = [
    ["Mendeteksi bahan makanan…", "22%"],
    ["Mencocokkan alergen…", "54%"],
    ["Menghitung skor keamanan…", "82%"],
    ["Menyiapkan hasil…", "96%"]
  ];

  for (const [text, width] of steps) {
    analyzingStep.textContent = text;
    progressFill.style.width = width;
    await sleep(DEMO_DELAY);
  }

  progressFill.style.width = "100%";
  await sleep(260);

  renderResult(SCENARIOS[scenarioIndex], photoSrc);
  analyzing.hidden = true;
  isAnalyzing = false;

  openSheet(resultSheet, resultBackdrop, resultClose);
}

function validateFile(file) {
  if (!file) return "Tidak ada file yang dipilih.";
  if (!file.type.startsWith("image/")) {
    return "Format tidak didukung. Gunakan gambar JPG, PNG, atau WEBP.";
  }
  if (file.size > MAX_BYTES) {
    return `Ukuran gambar ${formatBytes(file.size)} terlalu besar. Maksimal 10 MB.`;
  }
  return null;
}

async function handleFile(file) {
  if (isAnalyzing) return;
  const error = validateFile(file);
  if (error) {
    toast(error);
    return;
  }

  const token = ++scanToken;
  if (currentPhotoUrl && currentPhotoUrl.startsWith("blob:")) {
    URL.revokeObjectURL(currentPhotoUrl);
  }
  const url = URL.createObjectURL(file);
  currentPhotoUrl = url;

  const scenarioIndex = await guessScenario(file, url);
  if (token !== scanToken || isAnalyzing) return;
  runAnalysis(url, scenarioIndex);
}

function averageColor(src) {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      try {
        const canvas = document.createElement("canvas");
        canvas.width = 12;
        canvas.height = 12;
        const ctx = canvas.getContext("2d", { willReadFrequently: true });
        ctx.drawImage(img, 0, 0, 12, 12);
        const data = ctx.getImageData(0, 0, 12, 12).data;
        let r = 0;
        let g = 0;
        let b = 0;
        for (let i = 0; i < data.length; i += 4) {
          r += data[i];
          g += data[i + 1];
          b += data[i + 2];
        }
        const total = data.length / 4;
        resolve({ r: r / total, g: g / total, b: b / total });
      } catch {
        resolve(null);
      }
    };
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

async function guessScenario(file, url) {
  const name = (file.name || "").toLowerCase();
  if (/(nasi|goreng|rice|seafood|udang|seafood)/.test(name)) return 0;
  if (/(sandwich|roti|burger|ayam|chicken)/.test(name)) return 1;
  if (/(kue|cake|chocolate|cokelat|donat|dessert|manis)/.test(name)) return 2;
  if (/(salad|buah|fruit|yogurt|sayur)/.test(name)) return 3;

  const color = await averageColor(url);
  if (!color) return 0;

  const brightness = 0.299 * color.r + 0.587 * color.g + 0.114 * color.b;
  if (color.g > color.r * 1.06 && color.g > color.b * 1.1) return 3;
  if (brightness < 88) return 2;
  if (brightness > 168 && color.r >= color.b) return 1;
  return 0;
}

/* ================= Allergy profile ================= */
function renderAllergyOptions() {
  allergyOptionsEl.innerHTML = ALLERGY_OPTIONS.map((option) => {
    const active = draftAllergies.has(option.name);
    return `
      <button type="button" class="allergy-option${active ? " selected" : ""}"
        data-name="${escapeHtml(option.name)}" aria-pressed="${active}">
        <span class="ao-emoji" aria-hidden="true">${option.emoji}</span>
        <span>${escapeHtml(option.name)}</span>
        <span class="ao-check" aria-hidden="true">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round">
            <path d="m5 12 5 5L20 7" />
          </svg>
        </span>
      </button>`;
  }).join("");
}

function openAllergySheet() {
  draftAllergies = new Set(selectedAllergies);
  renderAllergyOptions();
  openSheet(allergySheet, allergyBackdrop, allergyClose);
}

/* ================= Events ================= */
cameraBtn.addEventListener("click", () => {
  cameraInput.value = "";
  cameraInput.click();
});

galleryBtn.addEventListener("click", () => {
  galleryInput.value = "";
  galleryInput.click();
});

demoBtn.addEventListener("click", () => {
  if (isAnalyzing) return;
  const sample = SAMPLES[sampleIndex % SAMPLES.length];
  sampleIndex += 1;
  if (currentPhotoUrl && currentPhotoUrl.startsWith("blob:")) {
    URL.revokeObjectURL(currentPhotoUrl);
  }
  currentPhotoUrl = sample.src;
  runAnalysis(sample.src, sample.scenario);
});

cameraInput.addEventListener("change", (event) => {
  const [file] = event.target.files;
  if (file) handleFile(file);
});

galleryInput.addEventListener("change", (event) => {
  const [file] = event.target.files;
  if (file) handleFile(file);
});

resultClose.addEventListener("click", () => closeSheet(resultSheet, resultBackdrop));
resultBackdrop.addEventListener("click", () => closeSheet(resultSheet, resultBackdrop));

scanAgainBtn.addEventListener("click", () => {
  closeSheet(resultSheet, resultBackdrop);
  cameraInput.value = "";
  cameraInput.click();
});

allergyBtn.addEventListener("click", openAllergySheet);
allergyClose.addEventListener("click", () => closeSheet(allergySheet, allergyBackdrop));
allergyBackdrop.addEventListener("click", () => closeSheet(allergySheet, allergyBackdrop));

allergyOptionsEl.addEventListener("click", (event) => {
  const button = event.target.closest(".allergy-option");
  if (!button) return;
  const name = button.dataset.name;
  if (!name) return;

  if (draftAllergies.has(name)) draftAllergies.delete(name);
  else draftAllergies.add(name);

  const active = draftAllergies.has(name);
  button.classList.toggle("selected", active);
  button.setAttribute("aria-pressed", String(active));
});

allergySaveBtn.addEventListener("click", () => {
  selectedAllergies = new Set(draftAllergies);
  persistAllergies();
  closeSheet(allergySheet, allergyBackdrop);
  toast(
    selectedAllergies.size
      ? `Preferensi disimpan: ${selectedAllergies.size} alergen.`
      : "Preferensi alergi dikosongkan."
  );
});

document.addEventListener("keydown", (event) => {
  if (event.key !== "Escape") return;
  if (!resultSheet.hidden) closeSheet(resultSheet, resultBackdrop);
  else if (!allergySheet.hidden) closeSheet(allergySheet, allergyBackdrop);
});

/* Drag & drop (memudahkan demo di laptop) */
["dragover", "drop"].forEach((type) => {
  window.addEventListener(type, (event) => event.preventDefault());
});
scanScreen.addEventListener("drop", (event) => {
  const [file] = event.dataTransfer?.files || [];
  if (file) handleFile(file);
});

/* ================= Init ================= */
updateAllergyBadge();
