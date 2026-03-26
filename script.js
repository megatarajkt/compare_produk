// ===============================
// script.js — Estimasi Ukuran Produk (single-unit-per-product + drag XY + rename)
// ===============================

// ===============================
// script.js — Estimasi Ukuran Produk (single-unit-per-product + drag XY + rename + lock)
// ===============================

const canvas = document.getElementById("kanvas");
const ctx = canvas.getContext("2d");
let scaleFactor = 1;

// Data produk awal (gunakan single unit per product: unit)
let produkList = [
  { panjang: 100, lebar: 50, tinggi: 80, unit: "cm", nama: "Produk 1", offsetCm: 0, offsetYCm: 0, locked: false }
];

// Konversi satuan ke cm
const satuanKeCm = {
  mm: x => x / 10,
  cm: x => x,
  m: x => x * 100,
  inch: x => x * 2.54
};

// Palet warna untuk produk
const warnaArr = ["#e53e3e", "#3182ce", "#38a169", "#d69e2e", "#805ad5", "#dd6b20", "#319795", "#e53e3e"];

// Drag state
let isDragging = false;
let dragIndex = -1;
let dragStartMouseX = 0;
let dragStartMouseY = 0;
let dragStartOffsetCm = 0;
let dragStartOffsetYCm = 0;

// ======= UI Helpers =======
function showAlert(message, type = 'error') {
  const alertContainer = document.getElementById('alertContainer');
  const alertDiv = document.createElement('div');
  alertDiv.className = `alert alert-${type}`;
  alertDiv.textContent = message;
  alertContainer.appendChild(alertDiv);
  
  setTimeout(() => {
    alertDiv.classList.add('fade-out');
    setTimeout(() => alertDiv.remove(), 500);
  }, 3000);
}

function isValidNumber(val, min = 1, max = 10000) {
  return !isNaN(val) && Number(val) >= min && Number(val) <= max && Number(val) > 0;
}

// ======= Helpers untuk posisi, unit & konversi warna =======
function ensureOffsets() {
  // Pastikan setiap produk punya offsetCm (dalam cm) dan offsetYCm dan locked
  let nextOffset = 0;
  produkList.forEach((p, i) => {
    if (typeof p.offsetCm !== 'number') {
      p.offsetCm = nextOffset;
    }
    if (typeof p.offsetYCm !== 'number') {
      p.offsetYCm = 0;
    }
    if (typeof p.locked !== 'boolean') {
      p.locked = false;
    }
    // Next offset setelah produk ini = current offset + panjang produk + gap 5cm
    const panjangCm = satuanKeCm[p.unit] ? satuanKeCm[p.unit](p.panjang) : p.panjang;
    nextOffset = p.offsetCm + panjangCm + 5;
  });
}

// Konversi hex -> rgba string, alpha 0..1
function hexToRgba(hex, alpha = 1) {
  if (!hex) return `rgba(0,0,0,${alpha})`;
  const h = hex.replace('#', '');
  const bigint = parseInt(h.length === 3 ? h.split('').map(ch => ch+ch).join('') : h, 16);
  const r = (bigint >> 16) & 255;
  const g = (bigint >> 8) & 255;
  const b = bigint & 255;
  return `rgba(${r},${g},${b},${alpha})`;
}

// Convert value from one unit to another while preserving physical size
function convertValueBetweenUnits(value, fromUnit, toUnit) {
  if (fromUnit === toUnit) return value;
  const inCm = (satuanKeCm[fromUnit] || satuanKeCm['cm'])(Number(value));
  const perToUnitInCm = (satuanKeCm[toUnit] || satuanKeCm['cm'])(1);
  return inCm / perToUnitInCm;
}

// ======= Actions / Controls =======
function simpanTinggi() {
  const input = document.getElementById("tinggiManusia");
  const t = parseFloat(input.value);
  
  if (!isValidNumber(t, 50, 300)) {
    showAlert("Tinggi badan harus diisi dan antara 50-300 cm", 'error');
    input.focus();
    return;
  }
  
  localStorage.setItem("tinggiManusia", t);
  showAlert("Tinggi badan berhasil disimpan!", 'success');
  gambarUlang();
}

function zoom(factor) {
  scaleFactor *= factor;
  scaleFactor = Math.max(0.1, Math.min(5, scaleFactor)); // Batasi zoom
  gambarUlang();
}

function resetZoom() {
  scaleFactor = 1;
  gambarUlang();
}

function resetSemua() {
  if (confirm("Apakah Anda yakin ingin mereset semua produk?")) {
    produkList = [{panjang: 100, lebar: 50, tinggi: 80, unit: "cm", nama: "Produk 1", offsetCm: 0, offsetYCm: 0, locked: false}];
    renderProdukInputs();
    gambarUlang();
    showAlert("Semua produk telah direset!", 'success');
  }
}

// ======= Gambar Manusia (kartun realistis sederhana) =======
function gambarManusia(ctx, baseX, baseY, tinggiPx) {
  const kepalaLebar = tinggiPx * 0.13;
  const kepalaTinggi = tinggiPx * 0.15;
  const leherLebar = tinggiPx * 0.06;
  const leherTinggi = tinggiPx * 0.05;
  const bahuLebar = tinggiPx * 0.22;
  const dadaTinggi = tinggiPx * 0.18;
  const pinggangLebar = tinggiPx * 0.16;
  const pinggangTinggi = tinggiPx * 0.12;
  const panggulLebar = tinggiPx * 0.18;
  const panggulTinggi = tinggiPx * 0.08;
  const pahaTinggi = tinggiPx * 0.25;
  const betisLebar = tinggiPx * 0.08;
  const betisTinggi = tinggiPx * 0.24;
  const lenganAtas = tinggiPx * 0.18;
  const lenganBawah = tinggiPx * 0.16;
  
  const kepalaY = baseY - tinggiPx + kepalaTinggi/2;
  const leherY = kepalaY + kepalaTinggi/2 + leherTinggi/2;
  const bahuY = leherY + leherTinggi/2;
  const dadaY = bahuY + dadaTinggi/2;
  const pinggangY = dadaY + dadaTinggi/2 + pinggangTinggi/2;
  const panggulY = pinggangY + pinggangTinggi/2 + panggulTinggi/2;
  const lututY = panggulY + panggulTinggi/2 + pahaTinggi;
  
  // Kepala & wajah
  ctx.fillStyle = "#f4c2a1";
  ctx.strokeStyle = "#d4a574";
  ctx.lineWidth = Math.max(1, tinggiPx * 0.003);
  ctx.beginPath();
  ctx.ellipse(baseX, kepalaY, kepalaLebar/2, kepalaTinggi/2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Rambut
  ctx.fillStyle = "#8b4513";
  ctx.beginPath();
  ctx.ellipse(baseX, kepalaY - kepalaTinggi * 0.15, kepalaLebar/2 * 1.05, kepalaTinggi/2 * 0.7, 0, Math.PI, 2 * Math.PI);
  ctx.fill();
  
  // Dahi highlight
  ctx.fillStyle = "#f9d5b8";
  ctx.beginPath();
  ctx.ellipse(baseX, kepalaY - kepalaTinggi * 0.1, kepalaLebar/2 * 0.7, kepalaTinggi/2 * 0.3, 0, Math.PI, 2 * Math.PI);
  ctx.fill();

  // Mata
  const eyeY = kepalaY - kepalaTinggi * 0.1;
  const eyeDistance = kepalaLebar * 0.25;
  const eyeWidth = kepalaLebar * 0.08;
  const eyeHeight = kepalaLebar * 0.04;
  ctx.fillStyle = "white";
  ctx.beginPath();
  ctx.ellipse(baseX - eyeDistance, eyeY, eyeWidth, eyeHeight, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#333";
  ctx.stroke();
  ctx.fillStyle = "#2d3748";
  ctx.beginPath();
  ctx.arc(baseX - eyeDistance, eyeY, eyeWidth * 0.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "white";
  ctx.beginPath();
  ctx.ellipse(baseX + eyeDistance, eyeY, eyeWidth, eyeHeight, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#333";
  ctx.stroke();
  ctx.fillStyle = "#2d3748";
  ctx.beginPath();
  ctx.arc(baseX + eyeDistance, eyeY, eyeWidth * 0.6, 0, Math.PI * 2);
  ctx.fill();

  // Alis
  ctx.strokeStyle = "#8b4513";
  ctx.lineWidth = Math.max(2, tinggiPx * 0.006);
  ctx.beginPath();
  ctx.moveTo(baseX - eyeDistance - eyeWidth, eyeY - eyeHeight * 1.5);
  ctx.lineTo(baseX - eyeDistance + eyeWidth, eyeY - eyeHeight * 1.2);
  ctx.moveTo(baseX + eyeDistance - eyeWidth, eyeY - eyeHeight * 1.2);
  ctx.lineTo(baseX + eyeDistance + eyeWidth, eyeY - eyeHeight * 1.5);
  ctx.stroke();

  // Hidung
  ctx.strokeStyle = "#d4a574";
  ctx.lineWidth = Math.max(1.5, tinggiPx * 0.004);
  ctx.beginPath();
  ctx.moveTo(baseX, eyeY + eyeHeight);
  ctx.lineTo(baseX - kepalaLebar * 0.03, kepalaY + kepalaTinggi * 0.1);
  ctx.lineTo(baseX, kepalaY + kepalaTinggi * 0.15);
  ctx.stroke();

  // Mulut
  ctx.strokeStyle = "#c77c5c";
  ctx.lineWidth = Math.max(2, tinggiPx * 0.006);
  ctx.beginPath();
  ctx.arc(baseX, kepalaY + kepalaTinggi * 0.25, kepalaLebar * 0.08, 0.2, Math.PI - 0.2);
  ctx.stroke();

  // Leher
  ctx.fillStyle = "#f4c2a1";
  ctx.beginPath();
  ctx.ellipse(baseX, leherY, leherLebar/2, leherTinggi/2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#d4a574";
  ctx.stroke();

  // Torso/baju
  ctx.fillStyle = "#4a90e2";
  ctx.strokeStyle = "#3a7bc8";
  ctx.lineWidth = Math.max(2, tinggiPx * 0.005);
  ctx.beginPath();
  ctx.ellipse(baseX, bahuY + dadaTinggi/2, bahuLebar/2, dadaTinggi/2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Kancing baju
  ctx.fillStyle = "#2c5282";
  for (let i = 0; i < 4; i++) {
    const buttonY = bahuY + (dadaTinggi / 4) * i;
    ctx.beginPath();
    ctx.arc(baseX, buttonY, Math.max(1, tinggiPx * 0.008), 0, Math.PI * 2);
    ctx.fill();
  }

  // Pinggang
  ctx.fillStyle = "#4a90e2";
  ctx.beginPath();
  ctx.ellipse(baseX, pinggangY, pinggangLebar/2, pinggangTinggi/2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Panggul/celana
  ctx.fillStyle = "#2d3748";
  ctx.strokeStyle = "#1a202c";
  ctx.beginPath();
  ctx.ellipse(baseX, panggulY, panggulLebar/2, panggulTinggi/2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Lengan
  const lenganKiriX = baseX - bahuLebar/2 - tinggiPx * 0.02;
  const lenganKananX = baseX + bahuLebar/2 + tinggiPx * 0.02;
  const sikuY = bahuY + lenganAtas;
  const tanganY = sikuY + lenganBawah;

  ctx.fillStyle = "#4a90e2";
  ctx.beginPath();
  ctx.ellipse(lenganKiriX, bahuY + lenganAtas/2, tinggiPx * 0.04, lenganAtas/2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "#f4c2a1";
  ctx.beginPath();
  ctx.ellipse(lenganKiriX - tinggiPx * 0.01, sikuY + lenganBawah/2, tinggiPx * 0.035, lenganBawah/2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#d4a574";
  ctx.stroke();

  ctx.fillStyle = "#4a90e2";
  ctx.strokeStyle = "#3a7bc8";
  ctx.beginPath();
  ctx.ellipse(lenganKananX, bahuY + lenganAtas/2, tinggiPx * 0.04, lenganAtas/2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "#f4c2a1";
  ctx.beginPath();
  ctx.ellipse(lenganKananX + tinggiPx * 0.01, sikuY + lenganBawah/2, tinggiPx * 0.035, lenganBawah/2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#d4a574";
  ctx.stroke();

  // Tangan
  const tanganSize = tinggiPx * 0.03;
  ctx.fillStyle = "#f4c2a1";
  ctx.beginPath();
  ctx.arc(lenganKiriX - tinggiPx * 0.01, tanganY, tanganSize, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(lenganKananX + tinggiPx * 0.01, tanganY, tanganSize, 0, Math.PI * 2);
  ctx.fill();

  // Kaki
  const kakiKiriX = baseX - panggulLebar/4;
  const kakiKananX = baseX + panggulLebar/4;
  ctx.fillStyle = "#2d3748";
  ctx.strokeStyle = "#1a202c";
  ctx.beginPath();
  ctx.ellipse(kakiKiriX, panggulY + panggulTinggi/2 + pahaTinggi/2, tinggiPx * 0.05, pahaTinggi/2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(kakiKananX, panggulY + panggulTinggi/2 + pahaTinggi/2, tinggiPx * 0.05, pahaTinggi/2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Betis
  ctx.fillStyle = "#f4c2a1";
  ctx.strokeStyle = "#d4a574";
  ctx.beginPath();
  ctx.ellipse(kakiKiriX, lututY + betisTinggi/2, betisLebar/2, betisTinggi/2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(kakiKananX, lututY + betisTinggi/2, betisLebar/2, betisTinggi/2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Sepatu
  const sepatuLebar = tinggiPx * 0.09;
  const sepatuTinggi = tinggiPx * 0.04;
  ctx.fillStyle = "#8b4513";
  ctx.strokeStyle = "#654321";
  ctx.beginPath();
  ctx.ellipse(kakiKiriX, baseY - sepatuTinggi/2, sepatuLebar/2, sepatuTinggi/2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(kakiKananX, baseY - sepatuTinggi/2, sepatuLebar/2, sepatuTinggi/2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Tali sepatu
  ctx.strokeStyle = "#654321";
  ctx.lineWidth = Math.max(1, tinggiPx * 0.003);
  ctx.beginPath();
  ctx.moveTo(kakiKiriX - sepatuLebar/4, baseY - sepatuTinggi);
  ctx.lineTo(kakiKiriX + sepatuLebar/4, baseY - sepatuTinggi);
  ctx.moveTo(kakiKananX - sepatuLebar/4, baseY - sepatuTinggi);
  ctx.lineTo(kakiKananX + sepatuLebar/4, baseY - sepatuTinggi);
  ctx.stroke();

  // Bayangan
  ctx.fillStyle = "rgba(0,0,0,0.2)";
  ctx.beginPath();
  ctx.ellipse(baseX, baseY + 5, bahuLebar/2 * 0.8, tinggiPx * 0.03, 0, 0, Math.PI * 2);
  ctx.fill();

  // Label tinggi
  ctx.fillStyle = "#2d3748";
  ctx.font = `bold ${Math.max(12, tinggiPx * 0.07)}px Arial`;
  ctx.textAlign = "center";
  ctx.strokeStyle = "white";
  ctx.lineWidth = 3;
  const tinggiCm = Math.round(parseFloat(localStorage.getItem("tinggiManusia") || 170));
  ctx.strokeText(`👤 ${tinggiCm} cm`, baseX, baseY + 30);
  ctx.fillText(`👤 ${tinggiCm} cm`, baseX, baseY + 30);
  ctx.lineWidth = 1;
}

// ======= Produk UI =======
function tambahProduk(defaults = {panjang: 100, lebar: 50, tinggi: 80, unit: "cm"}) {
  ensureOffsets();
  // Tentukan offset default berdasarkan produk terakhir
  let offset = 0;
  if (produkList.length > 0) {
    const last = produkList[produkList.length - 1];
    const lastPanjangCm = satuanKeCm[last.unit] ? satuanKeCm[last.unit](last.panjang) : last.panjang;
    offset = (typeof last.offsetCm === 'number' ? last.offsetCm : 0) + lastPanjangCm + 5;
  }
  const newProduk = {
    ...defaults, 
    nama: `Produk ${produkList.length + 1}`,
    offsetCm: offset,
    offsetYCm: 0
  };
  produkList.push(newProduk);
  renderProdukInputs();
  gambarUlang();
  showAlert("Produk baru berhasil ditambahkan!", 'success');
}

function hapusProduk(idx) {
  if (produkList.length > 1) {
    if (confirm(`Apakah Anda yakin ingin menghapus ${produkList[idx].nama}?`)) {
      produkList.splice(idx, 1);
      produkList.forEach((p, i) => { p.nama = `Produk ${i + 1}`; });
      renderProdukInputs();
      gambarUlang();
      showAlert("Produk berhasil dihapus!", 'success');
    }
  }
}

function renderProdukInputs() {
  const container = document.getElementById('produkContainer');
  container.innerHTML = "";
  
  produkList.forEach((p, i) => {
    const produkDiv = document.createElement('div');
    produkDiv.className = 'produk-group';
    produkDiv.id = 'produk' + i;
    produkDiv.style.borderLeft = `4px solid ${warnaArr[i % warnaArr.length]}`;

    // Gunakan input nama agar user mudah rename
    produkDiv.innerHTML = `
      <div style="display:flex;align-items:center;gap:0.6em;justify-content:space-between;">
        <div style="display:flex;align-items:center;gap:0.6em;">
          <span class="color-box" style="background: ${warnaArr[i % warnaArr.length]}; display: inline-block; width: 15px; height: 15px; margin-right: 0.2em; border-radius: 3px;"></span>
          <input id="nama${i}" class="produk-nama-input" type="text" value="${escapeHtml(p.nama)}" style="font-weight:700;border:1px solid transparent;background:transparent;min-width:120px;" />
        </div>
        <div style="display:flex;gap:0.5em;align-items:center;">
          <button onclick="hapusProduk(${i})" style="background: #e53e3e; color:white; border:none; padding:6px 8px; border-radius:6px;" ${produkList.length===1?"disabled":""}>
            🗑️ Hapus
          </button>
        </div>
      </div>
      
      <div class="dimension-row" style="margin-top:8px;">
        <span class="dimension-label">📏 Panjang:</span>
        <input id="panjang${i}" type="number" value="${p.panjang}" min="0.1" step="0.1" />
      </div>
      
      <div class="dimension-row">
        <span class="dimension-label">📐 Lebar:</span>
        <input id="lebar${i}" type="number" value="${p.lebar}" min="0.1" step="0.1" />
      </div>
      
      <div class="dimension-row">
        <span class="dimension-label">📏 Tinggi:</span>
        <input id="tinggi${i}" type="number" value="${p.tinggi}" min="0.1" step="0.1" />
      </div>

      <div class="dimension-row" style="margin-top:6px;">
        <span class="dimension-label">🔁 Satuan:</span>
        <select id="unit${i}">
          <option${p.unit==="cm"?" selected":""} value="cm">cm</option>
          <option${p.unit==="mm"?" selected":""} value="mm">mm</option>
          <option${p.unit==="m"?" selected":""} value="m">m</option>
          <option${p.unit==="inch"?" selected":""} value="inch">inch</option>
        </select>
      </div>`;

    // Inputs references
    const namaInput = produkDiv.querySelector(`#nama${i}`);
    const panjangInput = produkDiv.querySelector(`#panjang${i}`);
    const lebarInput = produkDiv.querySelector(`#lebar${i}`);
    const tinggiInput = produkDiv.querySelector(`#tinggi${i}`);
    const unitSelect = produkDiv.querySelector(`#unit${i}`);

    // Name editing: update model & legend immediately; save to localStorage on blur or Enter
    namaInput.addEventListener('input', (ev) => {
      p.nama = ev.target.value;
      updateLegend();
    });
    namaInput.addEventListener('blur', () => {
      saveProdukListToStorage();
    });
    namaInput.addEventListener('keydown', (ev) => {
      if (ev.key === 'Enter') {
        ev.preventDefault();
        namaInput.blur();
      }
    });

    function updateFromInputs() {
      const panjangVal = parseFloat(panjangInput.value);
      const lebarVal = parseFloat(lebarInput.value);
      const tinggiVal = parseFloat(tinggiInput.value);
      
      if (isValidNumber(panjangVal, 0.1) && isValidNumber(lebarVal, 0.1) && isValidNumber(tinggiVal, 0.1)) {
        p.panjang = panjangVal;
        p.lebar = lebarVal;
        p.tinggi = tinggiVal;
        // p.unit handled by unitSelect listener
        // Jika produk tidak punya offset, pastikan ada
        if (typeof p.offsetCm !== 'number') p.offsetCm = i * (p.panjang + 5);
        if (typeof p.offsetYCm !== 'number') p.offsetYCm = 0;
        gambarUlang();
        saveProdukListToStorage();
      }
    }

    panjangInput.addEventListener("input", updateFromInputs);
    lebarInput.addEventListener("input", updateFromInputs);
    tinggiInput.addEventListener("input", updateFromInputs);

    // Unit select: convert values when unit changes so physical size remains same
    unitSelect.addEventListener("change", (ev) => {
      const newUnit = ev.target.value;
      const oldUnit = p.unit || "cm";
      if (newUnit === oldUnit) return;
      // Convert each dimension to new unit preserving physical size
      p.panjang = Math.round(convertValueBetweenUnits(p.panjang, oldUnit, newUnit) * 100) / 100;
      p.lebar = Math.round(convertValueBetweenUnits(p.lebar, oldUnit, newUnit) * 100) / 100;
      p.tinggi = Math.round(convertValueBetweenUnits(p.tinggi, oldUnit, newUnit) * 100) / 100;
      p.unit = newUnit;
      // Update numeric inputs to reflect converted numbers
      panjangInput.value = p.panjang;
      lebarInput.value = p.lebar;
      tinggiInput.value = p.tinggi;
      gambarUlang();
      saveProdukListToStorage();
    });

    container.appendChild(produkDiv);
  });
  
  updateLegend();
}

function updateLegend() {
  const legend = document.getElementById('legend');
  legend.innerHTML = '<strong>🏷️ Legenda:</strong>';
  
  produkList.forEach((p, i) => {
    const legendItem = document.createElement('div');
    legendItem.className = 'legend-item';
    legendItem.innerHTML = `
      <div class="color-box" style="background: ${warnaArr[i % warnaArr.length]};"></div>
      <span>${escapeHtml(p.nama)} (${p.unit})</span>
    `;
    legend.appendChild(legendItem);
  });
}

// small helper to escape HTML when inserting into value attributes
function escapeHtml(text) {
  if (text === undefined || text === null) return '';
  return String(text).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function saveProdukListToStorage() {
  try {
    localStorage.setItem('produkList', JSON.stringify(produkList));
  } catch (e) {
    console.warn('Gagal menyimpan produkList:', e);
  }
}

// ======= Grid Helpers =======
function getGridStep(produkList, pixelPerCm, scaleFactor) {
  // Simpel: gunakan step yang proporsional terhadap pixelPerCm
  // Pilihan langkah dalam cm: 0.5, 1, 5, 10, 20, 50
  const pxPerCm = pixelPerCm;
  const preferredCm = pxPerCm > 60 ? 0.5 : (pxPerCm > 20 ? 1 : (pxPerCm > 6 ? 5 : 10));
  return preferredCm * pixelPerCm;
}

function drawGrid(ctx, canvas, gridStep, smallestUnit, scaleFactor) {
  ctx.save();
  ctx.strokeStyle = "rgba(0,0,0,0.06)";
  ctx.lineWidth = 1;
  
  for (let x = 0; x < canvas.width; x += gridStep) {
    ctx.beginPath();
    ctx.moveTo(Math.round(x) + 0.5, 0);
    ctx.lineTo(Math.round(x) + 0.5, canvas.height);
    ctx.stroke();
  }
  for (let y = 0; y < canvas.height; y += gridStep) {
    ctx.beginPath();
    ctx.moveTo(0, Math.round(y) + 0.5);
    ctx.lineTo(canvas.width, Math.round(y) + 0.5);
    ctx.stroke();
  }
  
  ctx.restore();
}

// ======= Gambar Ulang Kanvas =======
function gambarUlang() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  ensureOffsets();

  const tinggiManusia = parseFloat(localStorage.getItem("tinggiManusia") || 170);

  // Validasi
  const allValues = [tinggiManusia].concat(...produkList.map(p => [p.tinggi, p.panjang, p.lebar]));
  if (!allValues.every(n => isValidNumber(n, 0.1))) {
    ctx.font = "20px Arial";
    ctx.fillStyle = "#e53e3e";
    ctx.textAlign = "center";
    ctx.fillText("⚠️ Mohon periksa semua input dimensi", canvas.width/2, canvas.height/2);
    return;
  }

  const pixelPerCm = (canvas.height * 0.6 / tinggiManusia) * scaleFactor;
  const humanHeightPx = tinggiManusia * pixelPerCm;

  // Grid adaptif
  const gridStep = getGridStep(produkList, pixelPerCm, scaleFactor);
  const smallestUnit = "cm";
  drawGrid(ctx, canvas, gridStep, smallestUnit, scaleFactor);

  // Manusia
  const baseX = 120, baseY = canvas.height - 50;
  gambarManusia(ctx, baseX, baseY, humanHeightPx);

  const mode = document.getElementById("mode").value;
  ctx.lineWidth = 3;

  // Produk: gunakan basis offset dalam cm sehingga drag tetap konsisten di semua zoom/resize
  const baseLeftCm = 35; // posisi awal produk relatif (cm) dari kiri kanvas
  const baseLeftPx = baseLeftCm * pixelPerCm;

  produkList.forEach((p, idx) => {
    const baseColor = warnaArr[idx % warnaArr.length];
    ctx.strokeStyle = baseColor;
    ctx.fillStyle = hexToRgba(baseColor, 0.25);
    
    const panjangPx = satuanKeCm[p.unit](p.panjang) * pixelPerCm;
    const tinggiPx = satuanKeCm[p.unit](p.tinggi) * pixelPerCm;
    const lebarPx = satuanKeCm[p.unit](p.lebar) * pixelPerCm;

    // apply offsets (horizontal + vertical)
    const kotakX = baseLeftPx + (p.offsetCm || 0) * pixelPerCm;
    const kotakY = (canvas.height - 50) - ((p.offsetYCm || 0) * pixelPerCm); // offsetYCm positif => naik

    if (mode === "2d") {
      // Shadow
      ctx.fillStyle = "rgba(0,0,0,0.1)";
      ctx.fillRect(kotakX + 3, kotakY - tinggiPx + 3, panjangPx, tinggiPx);
      // Main
      ctx.fillStyle = hexToRgba(baseColor, 0.25);
      ctx.fillRect(kotakX, kotakY - tinggiPx, panjangPx, tinggiPx);
      ctx.strokeStyle = baseColor;
      ctx.strokeRect(kotakX, kotakY - tinggiPx, panjangPx, tinggiPx);
    } else {
      // 3D isometric (sederhana)
      const offsetX = lebarPx * 0.4;
      const offsetY = lebarPx * 0.3;
      const frontColor = hexToRgba(baseColor, 0.35);
      const topColor = hexToRgba(baseColor, 0.25);
      const rightColor = hexToRgba(baseColor, 0.18);
      
      // Shadow ground
      ctx.fillStyle = "rgba(0,0,0,0.1)";
      ctx.beginPath();
      ctx.moveTo(kotakX + 5, kotakY + 5);
      ctx.lineTo(kotakX + 5 + offsetX, kotakY + 5 - offsetY);
      ctx.lineTo(kotakX + 5 + offsetX + panjangPx, kotakY + 5 - offsetY);
      ctx.lineTo(kotakX + 5 + panjangPx, kotakY + 5);
      ctx.closePath();
      ctx.fill();

      // Front
      ctx.fillStyle = frontColor;
      ctx.fillRect(kotakX, kotakY - tinggiPx, panjangPx, tinggiPx);
      ctx.strokeStyle = baseColor;
      ctx.strokeRect(kotakX, kotakY - tinggiPx, panjangPx, tinggiPx);

      // Top
      ctx.fillStyle = topColor;
      ctx.beginPath();
      ctx.moveTo(kotakX, kotakY - tinggiPx);
      ctx.lineTo(kotakX + offsetX, kotakY - tinggiPx - offsetY);
      ctx.lineTo(kotakX + offsetX + panjangPx, kotakY - tinggiPx - offsetY);
      ctx.lineTo(kotakX + panjangPx, kotakY - tinggiPx);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Right
      ctx.fillStyle = rightColor;
      ctx.beginPath();
      ctx.moveTo(kotakX + panjangPx, kotakY - tinggiPx);
      ctx.lineTo(kotakX + panjangPx + offsetX, kotakY - tinggiPx - offsetY);
      ctx.lineTo(kotakX + panjangPx + offsetX, kotakY - offsetY);
      ctx.lineTo(kotakX + panjangPx, kotakY);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Edge lines
      ctx.strokeStyle = baseColor;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(kotakX + offsetX, kotakY - tinggiPx - offsetY);
      ctx.lineTo(kotakX + offsetX, kotakY - offsetY);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(kotakX + offsetX, kotakY - offsetY);
      ctx.lineTo(kotakX + offsetX + panjangPx, kotakY - offsetY);
      ctx.stroke();
    }

    // Label dimensi
    const labelY = kotakY + 20;
    const label2Y = kotakY + 35;
    ctx.fillStyle = "rgba(255,255,255,0.9)";
    ctx.fillRect(kotakX + panjangPx/2 - 50, labelY - 12, 100, 30);
    
    ctx.fillStyle = "#2d3748";
    ctx.font = `${Math.max(10, 12 * scaleFactor)}px Arial`;
    ctx.textAlign = "center";
    const pCm = Math.round(satuanKeCm[p.unit](p.panjang) * 10) / 10;
    const lCm = Math.round(satuanKeCm[p.unit](p.lebar) * 10) / 10;
    const tCm = Math.round(satuanKeCm[p.unit](p.tinggi) * 10) / 10;
    ctx.fillText(`📏 ${pCm} × ${lCm} × ${tCm} cm`, kotakX + panjangPx/2, labelY);
    ctx.fillText(`📦 ${p.nama}`, kotakX + panjangPx/2, label2Y);
    
    // Indikator dimensi (mode 3D)
    if (mode === "3d" && scaleFactor > 0.8) {
      ctx.strokeStyle = baseColor;
      ctx.lineWidth = 1;
      
      // Panjang
      ctx.beginPath();
      ctx.moveTo(kotakX - 10, kotakY);
      ctx.lineTo(kotakX + panjangPx + 10, kotakY);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(kotakX - 10, kotakY);
      ctx.lineTo(kotakX - 5, kotakY - 3);
      ctx.moveTo(kotakX - 10, kotakY);
      ctx.lineTo(kotakX - 5, kotakY + 3);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(kotakX + panjangPx + 10, kotakY);
      ctx.lineTo(kotakX + panjangPx + 5, kotakY - 3);
      ctx.moveTo(kotakX + panjangPx + 10, kotakY);
      ctx.lineTo(kotakX + panjangPx + 5, kotakY + 3);
      ctx.stroke();
      
      // Tinggi
      ctx.beginPath();
      ctx.moveTo(kotakX - 15, kotakY);
      ctx.lineTo(kotakX - 15, kotakY - tinggiPx);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(kotakX - 15, kotakY);
      ctx.lineTo(kotakX - 18, kotakY - 5);
      ctx.moveTo(kotakX - 15, kotakY);
      ctx.lineTo(kotakX - 12, kotakY - 5);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(kotakX - 15, kotakY - tinggiPx);
      ctx.lineTo(kotakX - 18, kotakY - tinggiPx + 5);
      ctx.moveTo(kotakX - 15, kotakY - tinggiPx);
      ctx.lineTo(kotakX - 12, kotakY - tinggiPx + 5);
      ctx.stroke();
    }
  });
  
  ctx.lineWidth = 1;
}

// ======= Event Listeners =======
document.getElementById("tinggiManusia").addEventListener("keypress", function(e) {
  if (e.key === "Enter") {
    simpanTinggi();
  }
});

// Simpan saat akan tutup
window.addEventListener('beforeunload', function() {
  try {
    localStorage.setItem('produkList', JSON.stringify(produkList));
    localStorage.setItem('scaleFactor', scaleFactor.toString());
  } catch(e) {
    console.warn('Gagal menyimpan state:', e);
  }
});

// --- Mouse / Touch handling for dragging products (horizontal + vertical) ---
function getCanvasMousePos(e) {
  const rect = canvas.getBoundingClientRect();
  let clientX, clientY;
  if (e.touches && e.touches.length) {
    clientX = e.touches[0].clientX;
    clientY = e.touches[0].clientY;
  } else {
    clientX = e.clientX;
    clientY = e.clientY;
  }
  return {
    x: clientX - rect.left,
    y: clientY - rect.top
  };
}

function pickProductAt(x, y) {
  // return index of topmost product under point (x,y) or -1
  const tinggiManusia = parseFloat(localStorage.getItem("tinggiManusia") || 170);
  const pixelPerCm = (canvas.height * 0.6 / tinggiManusia) * scaleFactor;
  const baseLeftCm = 35;
  const baseLeftPx = baseLeftCm * pixelPerCm;

  for (let i = produkList.length - 1; i >= 0; i--) {
    const p = produkList[i];
    const kotakX = baseLeftPx + (p.offsetCm || 0) * pixelPerCm;
    const kotakY = (canvas.height - 50) - ((p.offsetYCm || 0) * pixelPerCm);
    const panjangPx = satuanKeCm[p.unit](p.panjang) * pixelPerCm;
    const tinggiPx = satuanKeCm[p.unit](p.tinggi) * pixelPerCm;
    if (x >= kotakX && x <= kotakX + panjangPx && y >= kotakY - tinggiPx && y <= kotakY) {
      return i;
    }
  }
  return -1;
}

canvas.addEventListener('mousedown', (e) => {
  const pos = getCanvasMousePos(e);
  const idx = pickProductAt(pos.x, pos.y);
  if (idx >= 0) {
    isDragging = true;
    dragIndex = idx;
    dragStartMouseX = pos.x;
    dragStartMouseY = pos.y;
    dragStartOffsetCm = produkList[idx].offsetCm || 0;
    dragStartOffsetYCm = produkList[idx].offsetYCm || 0;
    canvas.style.cursor = 'grabbing';
  }
});

canvas.addEventListener('mousemove', (e) => {
  const pos = getCanvasMousePos(e);
  if (isDragging && dragIndex >= 0) {
    const tinggiManusia = parseFloat(localStorage.getItem("tinggiManusia") || 170);
    const pixelPerCm = (canvas.height * 0.6 / tinggiManusia) * scaleFactor;
    const dxPx = pos.x - dragStartMouseX;
    const dyPx = pos.y - dragStartMouseY;
    const dxCm = dxPx / pixelPerCm;
    // dy: mouse upward => negative dyPx, we want positive offsetYCm for upward movement
    const dyCm = (dragStartMouseY - pos.y) / pixelPerCm;
    // pembatasan (opsional): jangan biarkan bergeser terlalu jauh
    const newOffsetX = dragStartOffsetCm + dxCm;
    const newOffsetY = dragStartOffsetYCm + dyCm;
    produkList[dragIndex].offsetCm = Math.max(-200, Math.min(2000, newOffsetX));
    produkList[dragIndex].offsetYCm = Math.max(-500, Math.min(500, newOffsetY));
    gambarUlang();
  } else {
    // hover cursor feedback
    const idx = pickProductAt(pos.x, pos.y);
    canvas.style.cursor = idx >= 0 ? 'grab' : 'default';
  }
});

canvas.addEventListener('mouseup', (e) => {
  if (isDragging) {
    isDragging = false;
    dragIndex = -1;
    canvas.style.cursor = 'default';
    try { saveProdukListToStorage(); } catch(e){}
  }
});
canvas.addEventListener('mouseleave', (e) => {
  if (isDragging) {
    isDragging = false;
    dragIndex = -1;
    canvas.style.cursor = 'default';
    try { saveProdukListToStorage(); } catch(e){}
  }
});

// Touch
canvas.addEventListener('touchstart', (e) => {
  const pos = getCanvasMousePos(e);
  const idx = pickProductAt(pos.x, pos.y);
  if (idx >= 0) {
    isDragging = true;
    dragIndex = idx;
    dragStartMouseX = pos.x;
    dragStartMouseY = pos.y;
    dragStartOffsetCm = produkList[idx].offsetCm || 0;
    dragStartOffsetYCm = produkList[idx].offsetYCm || 0;
    canvas.style.cursor = 'grabbing';
    e.preventDefault();
  }
}, {passive: false});

canvas.addEventListener('touchmove', (e) => {
  if (!isDragging) return;
  const pos = getCanvasMousePos(e);
  const tinggiManusia = parseFloat(localStorage.getItem("tinggiManusia") || 170);
  const pixelPerCm = (canvas.height * 0.6 / tinggiManusia) * scaleFactor;
  const dxPx = pos.x - dragStartMouseX;
  const dyPx = pos.y - dragStartMouseY;
  const dxCm = dxPx / pixelPerCm;
  const dyCm = (dragStartMouseY - pos.y) / pixelPerCm;
  const newOffsetX = dragStartOffsetCm + dxCm;
  const newOffsetY = dragStartOffsetYCm + dyCm;
  produkList[dragIndex].offsetCm = Math.max(-200, Math.min(2000, newOffsetX));
  produkList[dragIndex].offsetYCm = Math.max(-500, Math.min(500, newOffsetY));
  gambarUlang();
  e.preventDefault();
}, {passive: false});

canvas.addEventListener('touchend', (e) => {
  if (isDragging) {
    isDragging = false;
    dragIndex = -1;
    canvas.style.cursor = 'default';
    try { saveProdukListToStorage(); } catch(e){}
  }
});

// Resize canvas responsif
function resizeCanvasToDisplaySize() {
  // Tetap mempertahankan rasio asli atau gunakan container width
  const containerWidth = Math.min(document.querySelector('.container').clientWidth - 40, 1400);
  // maintain aspect ratio 1200x700 -> gunakan lebar container atau default
  const desiredWidth = Math.max(600, containerWidth);
  const desiredHeight = Math.round((700 / 1200) * desiredWidth);
  canvas.width = desiredWidth;
  canvas.height = desiredHeight;
  gambarUlang();
}
window.addEventListener('resize', resizeCanvasToDisplaySize);

// Init — pastikan load data dulu, lalu migrasi unit jika perlu, lalu render
window.addEventListener('DOMContentLoaded', function() {
  try {
    const savedProdukList = localStorage.getItem('produkList');
    if (savedProdukList) {
      const parsed = JSON.parse(savedProdukList);
      if (Array.isArray(parsed) && parsed.length > 0) {
        // Migrate older format (unitP/unitL/unitT) to single unit per product
        produkList = parsed.map(p => {
          const prod = {...p};
          // If already has single unit property, keep it
          if (!prod.unit) {
            // if per-dimension units exist, choose unitP as canonical and convert others to it
            const up = prod.unitP || prod.unitL || prod.unitT || 'cm';
            prod.unit = up;
            try {
              if (prod.unitP && prod.unitP !== prod.unit) {
                prod.panjang = Math.round(convertValueBetweenUnits(prod.panjang, prod.unitP, prod.unit) * 100) / 100;
              }
              if (prod.unitL && prod.unitL !== prod.unit) {
                prod.lebar = Math.round(convertValueBetweenUnits(prod.lebar, prod.unitL, prod.unit) * 100) / 100;
              }
              if (prod.unitT && prod.unitT !== prod.unit) {
                prod.tinggi = Math.round(convertValueBetweenUnits(prod.tinggi, prod.unitT, prod.unit) * 100) / 100;
              }
            } catch (e) {
              // ignore conversion errors, keep numeric values as-is
            }
          }
          // Ensure offsets fields exist
          if (typeof prod.offsetCm !== 'number') prod.offsetCm = undefined;
          if (typeof prod.offsetYCm !== 'number') prod.offsetYCm = undefined;
          return prod;
        });
      }
    }
  } catch (e) {
    console.log('Error loading saved products:', e);
  }

  const savedScaleFactor = localStorage.getItem('scaleFactor');
  if (savedScaleFactor) {
    scaleFactor = parseFloat(savedScaleFactor) || 1;
  }

  const tinggi = localStorage.getItem("tinggiManusia");
  if (tinggi) {
    document.getElementById("tinggiManusia").value = tinggi;
  }

  ensureOffsets();
  renderProdukInputs();
  resizeCanvasToDisplaySize();
  showAlert("Aplikasi berhasil dimuat! Nama produk sekarang bisa diubah langsung.", 'success');
});

// Ekspor fungsi ke global agar bisa dipakai oleh atribut onclick di HTML
window.simpanTinggi = simpanTinggi;
window.tambahProduk = tambahProduk;
window.resetSemua = resetSemua;
window.zoom = zoom;
window.resetZoom = resetZoom;
window.gambarUlang = gambarUlang;
window.hapusProduk = hapusProduk;