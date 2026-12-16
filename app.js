// Penata Layanan Operasional Bidang Pengembangan Destinasi Pariwisata

// ===== BLOK: DNC_CONFIG =====
const IS_PREVIEW = false; // Ubah menjadi false SAAT DEPLOY PRODUKSI agar terhubung murni ke Firebase tanpa data dummy

// PASTE FIREBASE CONFIG ANDA DI SINI
const firebaseConfig = {
  apiKey: "AIzaSyDVZmWO4DWa_A4fvIzYRD5M-ZI1WMG9Q18",
  authDomain: "generator-rka-pangripta.firebaseapp.com",
  projectId: "generator-rka-pangripta",
  storageBucket: "generator-rka-pangripta.firebasestorage.app",
  messagingSenderId: "1041060578130",
  appId: "1:1041060578130:web:be1354a962b02636c3708b"
};

const COLLECTIONS = {
  pengguna: 'pengguna',
  proyek_rka: 'proyek_rka',
  kegiatan_rka: 'kegiatan_rka',
  rincian_belanja: 'rincian_belanja',
  kamus_satuan: 'kamus_satuan',
  riwayat_generate: 'riwayat_generate'
};

// ===== BLOK: DNC_PWA =====
(function initPwaDnc() {
  try {
    const faviconUrl = new URL('./favicon.png?v=4', location.href).href;
    const scopeUrl = new URL('./', location.href).href;
    const manifestObj = {
      name: 'Generator Skrip Entri RKA PANGRIPTA',
      short_name: 'GenRKA',
      start_url: location.href,
      scope: scopeUrl,
      display: 'standalone',
      background_color: '#F1F5F9',
      theme_color: '#1B365D',
      icons: [
        {
          src: faviconUrl,
          sizes: '192x192',
          type: 'image/png',
          purpose: 'any'
        },
        {
          src: faviconUrl,
          sizes: '512x512',
          type: 'image/png',
          purpose: 'any maskable'
        }
      ]
    };
    const link = document.createElement('link');
    link.rel = 'manifest';
    link.href = 'data:application/manifest+json;charset=utf-8,' + encodeURIComponent(JSON.stringify(manifestObj));
    document.head.appendChild(link);
    if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
      const swCode = "self.addEventListener('install',()=>self.skipWaiting());self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));";
      const swBlob = new Blob([swCode], { type: 'application/javascript' });
      navigator.serviceWorker.register(URL.createObjectURL(swBlob)).catch(() => {});
    }
  } catch (e) {}
})();

// ===== BLOK: DNC_CORE =====
const esc = v => String(v === null || v === undefined ? '' : v)
  .replace(/&/g, '&amp;').replace(/</g, '&lt;')
  .replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');

const teks = v => String(v === null || v === undefined ? '' : v).toLowerCase();

async function hashTeks(nilai) {
  const buf = new TextEncoder().encode(String(nilai || ''));
  const hash = await crypto.subtle.digest('SHA-256', buf);
  return Array.from(new Uint8Array(hash)).map(b => b.toString(16).padStart(2, '0')).join('');
}

function formatRupiah(angka) {
  const n = Number(angka || 0);
  return 'Rp ' + Math.round(n).toLocaleString('id-ID');
}

function formatTanggal(val) {
  if (!val) return '-';
  const d = val?.toDate ? val.toDate() : new Date(val);
  if (isNaN(d.getTime())) return String(val);
  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const yy = d.getFullYear();
  const hh = String(d.getHours()).padStart(2, '0');
  const mn = String(d.getMinutes()).padStart(2, '0');
  return `${dd}/${mm}/${yy} ${hh}:${mn}`;
}

function buatId(prefix) {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

function debounce(fn, delay = 250) {
  let t;
  return (...args) => {
    clearTimeout(t);
    t = setTimeout(() => fn(...args), delay);
  };
}

function togglePassword(idInput, btn) {
  const inp = document.getElementById(idInput);
  if (!inp) return;
  const isPass = inp.type === 'password';
  inp.type = isPass ? 'text' : 'password';
  const iconUse = btn.querySelector('use');
  if (iconUse) iconUse.setAttribute('href', isPass ? '#icon-eye-off' : '#icon-eye');
}

function tampilkanToast(pesan, tipe = 'info') {
  const wadah = document.getElementById('dnc-toast-container');
  if (!wadah) return;
  const el = document.createElement('div');
  el.className = `dnc-toast dnc-toast-${tipe}`;
  el.textContent = pesan;
  wadah.appendChild(el);
  setTimeout(() => { el.remove(); }, 3600);
}

async function denganLoading(btn, teksProses, kerja) {
  if (!btn) return await kerja();
  const asli = btn.innerHTML;
  btn.disabled = true;
  btn.textContent = teksProses;
  try { return await kerja(); }
  catch (e) { tampilkanToast(e.message || 'Terjadi kesalahan.', 'error'); return null; }
  finally { btn.disabled = false; btn.innerHTML = asli; }
}

function bukaKonfirmasi(pesan, judul = 'Konfirmasi Hapus') {
  return new Promise(resolve => {
    const ov = document.getElementById('dnc-modal-konfirmasi');
    document.getElementById('dnc-konf-judul').textContent = judul;
    document.getElementById('dnc-konf-pesan').innerHTML = pesan;
    ov.classList.remove('dnc-disembunyikan');
    const tutup = hasil => {
      ov.classList.add('dnc-disembunyikan');
      resolve(hasil);
    };
    document.getElementById('dnc-konf-ya').onclick = () => tutup(true);
    document.getElementById('dnc-konf-batal').onclick = () => tutup(false);
    document.getElementById('dnc-konf-tutup').onclick = () => tutup(false);
  });
}

let _chartJsPromise = null;
function muatChartJs() {
  if (window.Chart) return Promise.resolve(window.Chart);
  if (_chartJsPromise) return _chartJsPromise;
  _chartJsPromise = new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = 'https://cdn.jsdelivr.net/npm/chart.js@4.4.3/dist/chart.umd.min.js';
    s.onload = () => resolve(window.Chart);
    s.onerror = () => reject(new Error('Gagal memuat pustaka grafik.'));
    document.head.appendChild(s);
  });
  return _chartJsPromise;
}

let _sheetJsPromise = null;
function muatSheetJs() {
  if (window.XLSX) return Promise.resolve(window.XLSX);
  if (_sheetJsPromise) return _sheetJsPromise;
  _sheetJsPromise = new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = 'https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js';
    s.onload = () => resolve(window.XLSX);
    s.onerror = () => reject(new Error('Gagal memuat pustaka pembaca Excel (SheetJS).'));
    document.head.appendChild(s);
  });
  return _sheetJsPromise;
}

const sudahDimuat = {
  'DNC-M1': false,
  'DNC-M2': false,
  'DNC-M3': false,
  'DNC-M4': false,
  'DNC-M5': false
};

const stateMemori = {
  pengguna: [],
  proyek_rka: [],
  kegiatan_rka: [],
  rincian_belanja: [],
  kamus_satuan: [],
  riwayat_generate: []
};

function tandaiPerluMuatUlang(daftar = ['DNC-M1', 'DNC-M2', 'DNC-M3', 'DNC-M4', 'DNC-M5']) {
  daftar.forEach(k => { sudahDimuat[k] = false; });
}

// ===== BLOK: DNC_UI_HELPER =====
let _modalSubmitHandler = null;

function tutupModalFormDnc() {
  document.getElementById('dnc-modal-form').classList.add('dnc-disembunyikan');
  document.getElementById('dnc-modal-fields').innerHTML = '';
  _modalSubmitHandler = null;
}

function bukaModalFormDnc({ judul, tombolSimpan = 'Simpan', infoBanner = '', fields = [], nilaiAwal = {}, onSimpan }) {
  const ov = document.getElementById('dnc-modal-form');
  const wadah = document.getElementById('dnc-modal-fields');
  document.getElementById('dnc-modal-judul').textContent = judul;
  document.getElementById('dnc-modal-simpan').textContent = tombolSimpan;

  const html = (infoBanner ? `<div class="dnc-kotak-status dnc-kotak-status-warn" style="margin-bottom:14px;line-height:1.5;">${infoBanner}</div>` : '') + fields.map(f => {
    const val = nilaiAwal[f.name] !== undefined && nilaiAwal[f.name] !== null ? nilaiAwal[f.name] : (f.defaultValue ?? '');
    const req = f.required ? 'required' : '';
    const dis = f.disabled ? 'disabled' : '';
    const ph = f.placeholder ? `placeholder="${esc(f.placeholder)}"` : '';
    const step = f.step ? `step="${esc(f.step)}"` : '';
    const min = f.min !== undefined ? `min="${esc(f.min)}"` : '';
    let inputHtml = '';

    if (f.type === 'select') {
      const opts = (f.options || []).map(o => {
        const ovVal = typeof o === 'object' ? o.value : o;
        const ovLbl = typeof o === 'object' ? o.label : o;
        const sel = String(ovVal) === String(val) ? 'selected' : '';
        return `<option value="${esc(ovVal)}" ${sel}>${esc(ovLbl)}</option>`;
      }).join('');
      inputHtml = `<select id="dnc-fld-${esc(f.name)}" name="${esc(f.name)}" class="dnc-select" ${req} ${dis}>${opts}</select>`;
    } else if (f.type === 'textarea') {
      inputHtml = `<textarea id="dnc-fld-${esc(f.name)}" name="${esc(f.name)}" class="dnc-textarea" ${ph} ${req} ${dis}>${esc(val)}</textarea>`;
    } else if (f.type === 'password') {
      inputHtml = `<div class="dnc-wadah-input-password">
        <input type="password" id="dnc-fld-${esc(f.name)}" name="${esc(f.name)}" class="dnc-input" value="${esc(val)}" ${ph} ${req} ${dis}>
        <button type="button" class="dnc-tombol-intip" data-toggle-pass="dnc-fld-${esc(f.name)}" aria-label="Intip password"><svg class="dnc-ikon"><use href="#icon-eye"></use></svg></button>
      </div>`;
    } else {
      inputHtml = `<input type="${esc(f.type || 'text')}" id="dnc-fld-${esc(f.name)}" name="${esc(f.name)}" class="dnc-input" value="${esc(val)}" ${ph} ${step} ${min} ${req} ${dis}>`;
    }

    const hint = f.hint ? `<span class="dnc-teks-kecil">${esc(f.hint)}</span>` : '';
    return `<div class="dnc-grup-form"><label for="dnc-fld-${esc(f.name)}">${esc(f.label)}${f.required ? ' *' : ''}</label>${inputHtml}${hint}</div>`;
  }).join('');

  wadah.innerHTML = html;
  wadah.querySelectorAll('[data-toggle-pass]').forEach(btn => {
    btn.onclick = () => togglePassword(btn.getAttribute('data-toggle-pass'), btn);
  });

  _modalSubmitHandler = async e => {
    e.preventDefault();
    const hasil = {};
    fields.forEach(f => {
      const el = document.getElementById(`dnc-fld-${f.name}`);
      if (!el) return;
      if (f.type === 'number') hasil[f.name] = el.value === '' ? 0 : Number(el.value);
      else hasil[f.name] = el.value.trim();
    });
    const btnSimpan = document.getElementById('dnc-modal-simpan');
    const ok = await denganLoading(btnSimpan, 'Menyimpan...', () => onSimpan(hasil));
    if (ok !== false && ok !== null) tutupModalFormDnc();
  };

  ov.classList.remove('dnc-disembunyikan');
}

function renderTabelDnc(tbodyId, rows, kolomKonfig, pesanKosong = 'Belum ada data') {
  const tbody = document.getElementById(tbodyId);
  if (!tbody) return;
  if (!rows || !rows.length) {
    tbody.innerHTML = `<tr><td colspan="${kolomKonfig.length}" class="dnc-tabel-kosong">${esc(pesanKosong)}</td></tr>`;
    return;
  }
  tbody.innerHTML = rows.map((row, idx) => {
    const tds = kolomKonfig.map(k => {
      const cls = k.aksi ? ' class="dnc-sel-aksi"' : '';
      const lbl = k.aksi ? '' : ` data-label="${esc(k.label)}"`;
      const isi = typeof k.render === 'function' ? k.render(row, idx) : esc(row[k.key]);
      return `<td${cls}${lbl}>${isi}</td>`;
    }).join('');
    return `<tr>${tds}</tr>`;
  }).join('');
}

// ===== BLOK: DNC_DATA_LAYER =====
let fbApp = null;
let fbAuth = null;
let fbDb = null;
let fbModAuth = null;
let fbModFs = null;

// Data simulasi HANYA dibuat ketika IS_PREVIEW === true (1-2 record realistis per koleksi)
let memoriPreview = null;
if (IS_PREVIEW) {
  const nowIso = new Date().toISOString();
  memoriPreview = {
    pengguna: [
      { id: 'usr-admin-1', dibuat: nowIso, email: 'admin@dnc.id', nama_lengkap: 'Administrator RKA', role: 'Admin', password_hash: '' },
      { id: 'usr-op-1', dibuat: nowIso, email: 'operator@dnc.id', nama_lengkap: 'Operator Entri DIY', role: 'Operator', password_hash: 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855' }
    ],
    proyek_rka: [
      {
        id: 'prj-1', dibuat: nowIso, kode_proyek: 'RKA-DAIS-2028',
        nama_proyek: 'RKA DAIS Atraksi Wisata Budaya 2028', nama_opd: 'Dinas Pariwisata DIY',
        tahun_anggaran: 2028, nama_file_excel: 'RKA_DAIS_ATRAKSI_2028.xlsx',
        total_kegiatan: 2, total_item: 3, total_anomali: 1, total_anggaran: 25465100, dibuat_oleh: 'usr-admin-1'
      }
    ],
    kegiatan_rka: [
      {
        id: 'keg-1', dibuat: nowIso, proyek_id: 'prj-1', nama_sheet: 'Atraksi Pura PA 5 kali',
        nama_aktifitas: 'Fasilitasi Atraksi Wisata Wiyosan Dalem KGPAA Paku Alam X',
        nama_sub_aktifitas: 'Fasilitasi Atraksi Wisata Wiyosan Dalem KGPAA Paku Alam X',
        jumlah_item: 2, pagu_excel: 465100, total_ekstrak: 465100, selisih_pagu: 0, jumlah_anomali: 0
      },
      {
        id: 'keg-2', dibuat: nowIso, proyek_id: 'prj-1', nama_sheet: 'Festival Layang-Layang',
        nama_aktifitas: 'Festival Layang-Layang Internasional',
        nama_sub_aktifitas: 'Festival Layang-Layang Internasional',
        jumlah_item: 1, pagu_excel: 25000000, total_ekstrak: 25000000, selisih_pagu: 0, jumlah_anomali: 1
      }
    ],
    rincian_belanja: [
      {
        id: 'rnc-1', dibuat: nowIso, proyek_id: 'prj-1', kegiatan_id: 'keg-1', urutan_item: 1, baris_excel: 49,
        kode_rekening: '5.1.02.01.01.0025', nama_rekening: 'Belanja Alat/Bahan untuk Kegiatan Kantor-Kertas dan Cover',
        uraian: 'Kertas HVS F4', spesifikasi: 'Uk. 70 Gsm', koefisien_asli: '4 Rim',
        vol_1: 4, sat_1: 'rim', vol_2: 0, sat_2: '', vol_3: 0, sat_3: '', vol_4: 0, sat_4: '',
        harga_satuan: 69700, total_jumlah: 278800, status_validasi: 'OK', catatan_anomali: ''
      },
      {
        id: 'rnc-2', dibuat: nowIso, proyek_id: 'prj-1', kegiatan_id: 'keg-1', urutan_item: 2, baris_excel: 50,
        kode_rekening: '5.1.02.01.01.0025', nama_rekening: 'Belanja Alat/Bahan untuk Kegiatan Kantor-Kertas dan Cover',
        uraian: 'Kertas HVS A4', spesifikasi: 'Uk. 70 Gsm', koefisien_asli: '3 Rim',
        vol_1: 3, sat_1: 'rim', vol_2: 0, sat_2: '', vol_3: 0, sat_3: '', vol_4: 0, sat_4: '',
        harga_satuan: 62100, total_jumlah: 186300, status_validasi: 'OK', catatan_anomali: ''
      },
      {
        id: 'rnc-3', dibuat: nowIso, proyek_id: 'prj-1', kegiatan_id: 'keg-2', urutan_item: 1, baris_excel: 128,
        kode_rekening: '5.1.02.02.01.0025', nama_rekening: 'Belanja Jasa Tenaga Kesenian dan Kebudayaan',
        uraian: 'Atraksi Kesenian / Seni Pertunjukan', spesifikasi: 'Kategori Sedang : Acara Tk Lokal',
        koefisien_asli: '1 paket', vol_1: 2, sat_1: 'paket', vol_2: 0, sat_2: '', vol_3: 0, sat_3: '', vol_4: 0, sat_4: '',
        harga_satuan: 12500000, total_jumlah: 25000000, status_validasi: 'Anomali',
        catatan_anomali: 'Di Excel tertulis koefisien "1 paket", tetapi jumlah volumenya 2 paket. Sistem sementara mengisi Volume 1 = 2 paket agar total anggaran tetap sama dengan Excel.'
      }
    ],
    kamus_satuan: [
      { id: 'sat-1', dibuat: nowIso, kode_excel: 'hr', satuan_baku: 'hari', daftar_alias: 'hari, hr' },
      { id: 'sat-2', dibuat: nowIso, kode_excel: 'org', satuan_baku: 'orang', daftar_alias: 'orang, org, ok' }
    ],
    riwayat_generate: [
      {
        id: 'gen-1', dibuat: nowIso, proyek_id: 'prj-1', cakupan_mode: 'Satu Kegiatan',
        daftar_kegiatan: 'Atraksi Pura PA 5 kali', nama_file_js: 'panel_bantu_atraksi_pura_pa.js',
        jumlah_item: 2, total_anggaran: 465100, versi_template: 'PANGRIPTA Mantine v7', dibuat_oleh: 'usr-admin-1'
      }
    ]
  };
}

async function initFirebaseProduksi() {
  if (IS_PREVIEW || fbDb) return;
  const modApp = await import('https://www.gstatic.com/firebasejs/11.0.2/firebase-app.js');
  fbModAuth = await import('https://www.gstatic.com/firebasejs/11.0.2/firebase-auth.js');
  fbModFs = await import('https://www.gstatic.com/firebasejs/11.0.2/firebase-firestore.js');
  fbApp = modApp.initializeApp(firebaseConfig);
  fbAuth = fbModAuth.getAuth(fbApp);
  fbDb = fbModFs.getFirestore(fbApp);
}

async function dbList(namaKol, opsi = {}) {
  if (IS_PREVIEW) {
    let arr = (memoriPreview[namaKol] || []).map(x => ({ ...x }));
    if (opsi.where) {
      opsi.where.forEach(([f, op, v]) => {
        if (op === '==') arr = arr.filter(item => item[f] === v);
      });
    }
    arr.sort((a, b) => String(b.dibuat || '').localeCompare(String(a.dibuat || '')));
    if (opsi.limit) arr = arr.slice(0, opsi.limit);
    return arr;
  }
  await initFirebaseProduksi();
  const colRef = fbModFs.collection(fbDb, namaKol);
  const constraints = [];
  if (opsi.where) {
    opsi.where.forEach(([f, op, v]) => constraints.push(fbModFs.where(f, op, v)));
  }
  if (opsi.orderBy) {
    constraints.push(fbModFs.orderBy(opsi.orderBy, opsi.orderDir || 'desc'));
  }
  if (opsi.limit) constraints.push(fbModFs.limit(opsi.limit));
  const q = constraints.length ? fbModFs.query(colRef, ...constraints) : colRef;
  const snap = await fbModFs.getDocs(q);
  const res = snap.docs.map(d => ({ id: d.id, ...d.data() }));
  if (!opsi.orderBy) res.sort((a, b) => String(b.dibuat || '').localeCompare(String(a.dibuat || '')));
  return res;
}

async function cekUnik(namaKol, field, nilai, kecualiId = null) {
  const target = teks(nilai).trim();
  if (!target) return;
  const daftar = await dbList(namaKol);
  const duplikat = daftar.find(x => x.id !== kecualiId && teks(x[field]).trim() === target);
  if (duplikat) throw new Error(`Nilai "${nilai}" pada kolom ${field} sudah digunakan.`);
}

async function dbCreate(namaKol, data, customId = null) {
  const id = customId || buatId(namaKol.slice(0, 3));
  const payload = { ...data, id, dibuat: data.dibuat || new Date().toISOString() };
  if (IS_PREVIEW) {
    memoriPreview[namaKol].unshift(payload);
    return payload;
  }
  await initFirebaseProduksi();
  await fbModFs.setDoc(fbModFs.doc(fbDb, namaKol, id), payload);
  return payload;
}

async function dbUpdate(namaKol, id, patch) {
  if (IS_PREVIEW) {
    const arr = memoriPreview[namaKol] || [];
    const idx = arr.findIndex(x => x.id === id);
    if (idx >= 0) arr[idx] = { ...arr[idx], ...patch };
    return arr[idx];
  }
  await initFirebaseProduksi();
  await fbModFs.updateDoc(fbModFs.doc(fbDb, namaKol, id), patch);
  return { id, ...patch };
}

async function dbDelete(namaKol, id) {
  if (IS_PREVIEW) {
    memoriPreview[namaKol] = (memoriPreview[namaKol] || []).filter(x => x.id !== id);
    return true;
  }
  await initFirebaseProduksi();
  await fbModFs.deleteDoc(fbModFs.doc(fbDb, namaKol, id));
  return true;
}

async function dbBatchCreate(namaKol, items) {
  if (!items.length) return;
  if (IS_PREVIEW) {
    items.forEach(it => memoriPreview[namaKol].push({ ...it }));
    return;
  }
  await initFirebaseProduksi();
  const ukuranChunk = 400;
  for (let i = 0; i < items.length; i += ukuranChunk) {
    const chunk = items.slice(i, i + ukuranChunk);
    const batch = fbModFs.writeBatch(fbDb);
    chunk.forEach(it => {
      batch.set(fbModFs.doc(fbDb, namaKol, it.id), it);
    });
    await batch.commit();
  }
}

async function dbBatchDelete(namaKol, daftarId) {
  if (!daftarId.length) return;
  if (IS_PREVIEW) {
    const setId = new Set(daftarId);
    memoriPreview[namaKol] = (memoriPreview[namaKol] || []).filter(x => !setId.has(x.id));
    return;
  }
  await initFirebaseProduksi();
  const ukuranChunk = 400;
  for (let i = 0; i < daftarId.length; i += ukuranChunk) {
    const chunk = daftarId.slice(i, i + ukuranChunk);
    const batch = fbModFs.writeBatch(fbDb);
    chunk.forEach(id => batch.delete(fbModFs.doc(fbDb, namaKol, id)));
    await batch.commit();
  }
}

// ===== BLOK: DNC_AUTH =====
let penggunaAktif = null;

function renderUiModePreview() {
  const loginSlot = document.getElementById('dnc-preview-login-slot');
  const bannerSlot = document.getElementById('dnc-preview-banner-slot');
  if (!IS_PREVIEW) {
    if (loginSlot) loginSlot.innerHTML = '';
    if (bannerSlot) bannerSlot.innerHTML = '';
    return;
  }
  if (loginSlot) {
    loginSlot.innerHTML = `<div class="dnc-preview-login-box">
      <strong>Mode Preview Aktif</strong><br>
      Admin: <code>admin@dnc.id</code> | Operator: <code>operator@dnc.id</code><br>
      Password uji coba: <code>123456</code> (data disimpan di memori sementara).
    </div>`;
  }
  if (bannerSlot) {
    bannerSlot.innerHTML = `<div class="dnc-banner-preview">
      <span>Mode Preview (Simulasi Memori Sementara) — Ubah <code>IS_PREVIEW = false</code> di <code>app.js</code> untuk koneksi Firebase produksi.</span>
    </div>`;
  }
}

function terapkanSesiLogin(profil) {
  penggunaAktif = profil;
  document.getElementById('dnc-halaman-login').classList.add('dnc-disembunyikan');
  document.getElementById('dnc-app').classList.remove('dnc-disembunyikan');

  const inisial = (profil.nama_lengkap || profil.email || 'U').slice(0, 1).toUpperCase();
  document.getElementById('dnc-sidebar-avatar').textContent = inisial;
  document.getElementById('dnc-sidebar-nama').textContent = profil.nama_lengkap || profil.email;
  document.getElementById('dnc-sidebar-role').textContent = profil.role;
  document.getElementById('dnc-hp-user-nama').textContent = profil.nama_lengkap || profil.email;

  const isAdmin = profil.role === 'Admin';
  document.querySelectorAll('[data-admin-only="true"]').forEach(el => {
    el.classList.toggle('dnc-disembunyikan', !isAdmin);
  });

  tandaiPerluMuatUlang();
  bukaMenu('DNC-M1');
}

async function prosesLogin(e) {
  e.preventDefault();
  const email = document.getElementById('dnc-login-email').value.trim().toLowerCase();
  const password = document.getElementById('dnc-login-password').value;
  const btn = document.getElementById('dnc-btn-masuk');

  await denganLoading(btn, 'Memeriksa...', async () => {
    if (!email || !password) throw new Error('Email dan password wajib diisi.');

    if (IS_PREVIEW) {
      if (password !== '123456') throw new Error('Password uji coba salah (gunakan 123456).');
      const profil = memoriPreview.pengguna.find(u => teks(u.email) === email);
      if (!profil) throw new Error(`Akun "${email}" tidak ditemukan pada data preview.`);
      terapkanSesiLogin(profil);
      tampilkanToast(`Selamat datang, ${profil.nama_lengkap} (${profil.role}).`, 'sukses');
      return;
    }

    await initFirebaseProduksi();
    const hashPass = await hashTeks(password);
    const daftarUser = await dbList(COLLECTIONS.pengguna, { where: [['email', '==', email]] });

    // 1. Deteksi otomatis akun Operator (berbasis koleksi pengguna Firestore + hash SHA-256)
    const kandidatOp = daftarUser.find(u => u.role === 'Operator');
    if (kandidatOp && kandidatOp.password_hash) {
      if (kandidatOp.password_hash === hashPass) {
        terapkanSesiLogin(kandidatOp);
        tampilkanToast(`Berhasil masuk sebagai ${kandidatOp.nama_lengkap} (Operator).`, 'sukses');
        return;
      }
      throw new Error('Password untuk akun Operator tidak cocok.');
    }

    // 2. Deteksi otomatis akun Admin (atau akun terdaftar di Firebase Authentication)
    try {
      const cred = await fbModAuth.signInWithEmailAndPassword(fbAuth, email, password);
      const snap = await fbModFs.getDoc(fbModFs.doc(fbDb, COLLECTIONS.pengguna, cred.user.uid));
      let profil;
      if (snap.exists()) {
        profil = { id: snap.id, ...snap.data() };
      } else {
        const cocokEmail = daftarUser.find(u => teks(u.email) === email);
        profil = {
          id: cred.user.uid,
          dibuat: new Date().toISOString(),
          email: cred.user.email,
          nama_lengkap: cocokEmail?.nama_lengkap || cred.user.displayName || 'Administrator',
          role: cocokEmail?.role || 'Admin'
        };
        await fbModFs.setDoc(fbModFs.doc(fbDb, COLLECTIONS.pengguna, cred.user.uid), profil);
      }
      terapkanSesiLogin(profil);
      tampilkanToast(`Berhasil masuk sebagai ${profil.nama_lengkap} (${profil.role}).`, 'sukses');
    } catch (err) {
      if (err && String(err.code || '').startsWith('auth/')) {
        throw new Error('Email atau password tidak cocok. Periksa kembali kredensial Anda.');
      }
      throw err;
    }
  });
}

async function keluarAplikasi() {
  if (!IS_PREVIEW && fbAuth && fbModAuth) {
    try { await fbModAuth.signOut(fbAuth); } catch (e) {}
  }
  penggunaAktif = null;
  document.getElementById('dnc-app').classList.add('dnc-disembunyikan');
  document.getElementById('dnc-halaman-login').classList.remove('dnc-disembunyikan');
  document.getElementById('dnc-form-login').reset();
  tampilkanToast('Anda telah keluar dari sistem.', 'info');
}

// ===== BLOK: DNC_M1_DASHBOARD =====
let chartAnggaranInst = null;
let chartValidasiInst = null;

async function muatDataDasar() {
  const [proyek, kegiatan, rincian, kamus] = await Promise.all([
    dbList(COLLECTIONS.proyek_rka),
    dbList(COLLECTIONS.kegiatan_rka),
    dbList(COLLECTIONS.rincian_belanja),
    dbList(COLLECTIONS.kamus_satuan)
  ]);
  stateMemori.proyek_rka = proyek;
  stateMemori.kegiatan_rka = kegiatan;
  stateMemori.rincian_belanja = rincian;
  stateMemori.kamus_satuan = kamus;
}

async function muatMenuM1(paksa = false) {
  if (!sudahDimuat['DNC-M1'] || paksa) {
    await muatDataDasar();
    sudahDimuat['DNC-M1'] = true;
  }
  isiOpsiFilterProyek('dnc-m1-filter-proyek', 'Semua Proyek RKA');
  await renderDashboardM1();
}

function isiOpsiFilterProyek(selectId, labelSemua = null) {
  const sel = document.getElementById(selectId);
  if (!sel) return;
  const valLama = sel.value;
  const awal = labelSemua ? `<option value="">${esc(labelSemua)}</option>` : '';
  const opsi = stateMemori.proyek_rka.map(p =>
    `<option value="${esc(p.id)}">${esc(p.kode_proyek)} — ${esc(p.nama_proyek)} (${esc(p.tahun_anggaran)})</option>`
  ).join('');
  sel.innerHTML = awal + opsi;
  if (valLama && stateMemori.proyek_rka.some(p => p.id === valLama)) sel.value = valLama;
  else if (!labelSemua && stateMemori.proyek_rka.length) sel.value = stateMemori.proyek_rka[0].id;
}

async function renderDashboardM1() {
  const proyekId = document.getElementById('dnc-m1-filter-proyek').value;
  const proyekList = proyekId ? stateMemori.proyek_rka.filter(p => p.id === proyekId) : stateMemori.proyek_rka;
  const kegList = proyekId ? stateMemori.kegiatan_rka.filter(k => k.proyek_id === proyekId) : stateMemori.kegiatan_rka;
  const rincList = proyekId ? stateMemori.rincian_belanja.filter(r => r.proyek_id === proyekId) : stateMemori.rincian_belanja;

  const anomaliList = rincList.filter(r => r.status_validasi === 'Anomali');
  const okCount = rincList.length - anomaliList.length;
  const totalRp = rincList.reduce((s, r) => s + Number(r.total_jumlah || 0), 0);

  document.getElementById('dnc-kpi-proyek').textContent = proyekList.length.toLocaleString('id-ID');
  document.getElementById('dnc-kpi-kegiatan').textContent = kegList.length.toLocaleString('id-ID');
  document.getElementById('dnc-kpi-item').textContent = rincList.length.toLocaleString('id-ID');
  document.getElementById('dnc-kpi-anomali').textContent = anomaliList.length.toLocaleString('id-ID');
  document.getElementById('dnc-kpi-anggaran').textContent = formatRupiah(totalRp);

  const persen = rincList.length ? Math.round((okCount / rincList.length) * 100) : 0;
  document.getElementById('dnc-m1-prog-teks').textContent = `Kesiapan Data Valid: ${okCount} / ${rincList.length} item`;
  document.getElementById('dnc-m1-prog-persen').textContent = `${persen}%`;
  document.getElementById('dnc-m1-prog-bar').style.width = `${persen}%`;

  const petaKeg = Object.fromEntries(stateMemori.kegiatan_rka.map(k => [k.id, k.nama_sheet]));
  renderTabelDnc('dnc-m1-tbody-anomali', anomaliList, [
    { label: 'Kegiatan', render: r => esc(petaKeg[r.kegiatan_id] || '-') },
    { label: 'Baris', render: r => esc(r.baris_excel || '-') },
    { label: 'Kode Rekening', render: r => `<span class="dnc-mono">${esc(r.kode_rekening)}</span>` },
    { label: 'Uraian', render: r => `<strong>${esc(r.uraian)}</strong><span class="dnc-teks-kecil">${esc(r.spesifikasi || '-')}</span>` },
    { label: 'Koefisien Asli', render: r => `<span class="dnc-mono">${esc(r.koefisien_asli || '-')}</span>` },
    { label: 'Total (Rp)', render: r => `<span class="dnc-nominal">${formatRupiah(r.total_jumlah)}</span>` },
    { label: 'Catatan Anomali', render: r => renderKotakAnomaliRamah(r) },
    {
      label: 'Aksi', aksi: true,
      render: r => `<div class="dnc-tombol-aksi-grup"><button type="button" class="dnc-tombol dnc-tombol-utama dnc-tombol-kecil" data-m1-koreksi="${esc(r.id)}">Koreksi</button></div>`
    }
  ], 'Tidak ada data bermasalah. Semua rincian sudah cocok dan siap dibuatkan skrip.');

  document.querySelectorAll('[data-m1-koreksi]').forEach(btn => {
    btn.onclick = () => {
      const item = stateMemori.rincian_belanja.find(r => r.id === btn.getAttribute('data-m1-koreksi'));
      if (item) bukaModalRincian(item);
    };
  });

  try {
    const ChartLib = await muatChartJs();
    if (chartAnggaranInst) chartAnggaranInst.destroy();
    if (chartValidasiInst) chartValidasiInst.destroy();

    const labelsKeg = kegList.slice(0, 12).map(k => k.nama_sheet.length > 22 ? k.nama_sheet.slice(0, 22) + '…' : k.nama_sheet);
    const dataKeg = kegList.slice(0, 12).map(k => Number(k.total_ekstrak || 0));

    chartAnggaranInst = new ChartLib(document.getElementById('dnc-chart-anggaran'), {
      type: 'bar',
      data: {
        labels: labelsKeg.length ? labelsKeg : ['Belum ada kegiatan'],
        datasets: [{
          label: 'Total Anggaran (Rp)',
          data: dataKeg.length ? dataKeg : [0],
          backgroundColor: '#2563EB',
          borderRadius: 6
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { display: false } },
        scales: { y: { ticks: { callback: v => 'Rp ' + (Number(v) / 1e6).toFixed(0) + ' Jt' } } }
      }
    });

    chartValidasiInst = new ChartLib(document.getElementById('dnc-chart-validasi'), {
      type: 'doughnut',
      data: {
        labels: ['OK (Valid)', 'Anomali'],
        datasets: [{
          data: [okCount, anomaliList.length],
          backgroundColor: ['#16A34A', '#F59E0B'],
          borderWidth: 0
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        cutout: '62%',
        plugins: { legend: { position: 'bottom' } }
      }
    });
  } catch (e) {}
}

// ===== BLOK: DNC_M2_PROYEK_IMPOR =====
let hasilParseSementara = null;

function petaNormalisasiSatuan() {
  const base = {
    hr: 'hari', hari: 'hari', org: 'orang', orang: 'orang', bh: 'buah', buah: 'buah',
    m: 'meter', meter: 'meter', unit: 'unit', kali: 'kali', paket: 'paket',
    lembar: 'lembar', lbr: 'lembar', rim: 'rim', set: 'set', kegiatan: 'kegiatan',
    kelompok: 'kelompok', 'per tayang': 'per tayang', 'orang/hari': 'orang/hari',
    'org/kmr': 'orang/kamar', 'orang/acara': 'orang/acara', 'orang/kegiatan': 'orang/kegiatan',
    'orang /kali': 'orang/kali', 'orang / kali': 'orang/kali', 'orang/kali': 'orang/kali',
    'unit/hari': 'unit/hari'
  };
  stateMemori.kamus_satuan.forEach(k => {
    base[teks(k.kode_excel).trim()] = k.satuan_baku;
  });
  return base;
}

function normalisasiSatuan(u, peta) {
  const clean = String(u || '').replace(/\s+/g, ' ').trim().toLowerCase();
  return peta[clean] || clean;
}

function pecahKoefisien(koefStr, volExcel, satExcel, petaSat) {
  const txt = String(koefStr || '').trim();
  if (!txt) return { parts: [{ vol: volExcel, sat: normalisasiSatuan(satExcel, petaSat) }], cocok: true, valid: true, prod: Number(volExcel || 0) };
  const segmen = txt.split(/\s*[xX×\*]\s*/).filter(Boolean);
  const parts = [];
  let prod = 1;
  let valid = segmen.length > 0;
  segmen.forEach(s => {
    const m = s.trim().match(/^(\d+(?:[.,]\d+)?)\s*(.*)$/);
    if (m) {
      const n = parseFloat(m[1].replace(',', '.'));
      prod *= n;
      parts.push({ vol: Number.isInteger(n) ? parseInt(n, 10) : n, sat: normalisasiSatuan(m[2], petaSat) });
    } else {
      valid = false;
    }
  });
  const cocok = valid && Math.abs(prod - Number(volExcel || 0)) < 0.0001;
  return { parts: parts.slice(0, 4), cocok, valid, prod };
}

function buatCatatanAnomaliRamah(koefStr, nVol, satStr, hasilKoef) {
  const koefClean = String(koefStr || '').trim() || '(kosong)';
  const satClean = String(satStr || '').trim();
  const volLabel = satClean ? `${nVol} ${satClean}` : String(nVol);
  if (!hasilKoef.valid) {
    return `Tulisan koefisien "${koefClean}" di Excel tidak bisa dihitung otomatis, sedangkan kolom Volume berisi ${volLabel}. Sistem sementara mengisi Volume 1 = ${volLabel} agar total anggaran tetap sama dengan Excel.`;
  }
  const adaKali = /[xX×\*]/.test(koefClean);
  const infoHasil = adaKali ? ` (hasil perkalian ${hasilKoef.prod})` : '';
  return `Di Excel tertulis koefisien "${koefClean}"${infoHasil}, tetapi jumlah volumenya ${volLabel}. Sistem sementara mengisi Volume 1 = ${volLabel} agar total anggaran tetap sama dengan Excel.`;
}

function uraikanAnomaliRamah(r) {
  const raw = String(r?.catatan_anomali || '').trim();
  const totalTxt = Number(r?.total_jumlah || 0) > 0 ? ` (total ${formatRupiah(r.total_jumlah)})` : '';
  const saranDefault = 'Klik tombol Koreksi untuk memastikan jumlahnya (atau pecah ke Volume 1–4), lalu ubah status menjadi OK.';

  // Deteksi & terjemahkan otomatis catatan format teknis lama yang sudah tersimpan di Firestore
  const mLama = raw.match(/^Koefisien\s+'([^']*)'\s*!=\s*Volume\s+([0-9.,]+)\s*([^.]*)\./i);
  if (mLama) {
    const koefTxt = (mLama[1] || r?.koefisien_asli || '-').trim();
    const volTxt = mLama[2].trim();
    const satTxt = (mLama[3] || r?.sat_1 || '').trim();
    const volLabel = satTxt ? `${volTxt} ${satTxt}` : volTxt;
    const detail = `Di Excel tertulis koefisien "${koefTxt}", tetapi kolom Volume berisi ${volLabel}${totalTxt}. Sistem sementara mengisi Volume 1 = ${volLabel} agar total anggaran tetap sama dengan Excel.`;
    return {
      judul: 'Tulisan Koefisien & Volume di Excel berbeda',
      detail,
      saran: saranDefault,
      teksPenuh: `${detail} ${saranDefault}`
    };
  }

  if (raw && (/^Di Excel tertulis koefisien/i.test(raw) || /^Tulisan koefisien/i.test(raw))) {
    const judul = /^Tulisan koefisien/i.test(raw)
      ? 'Format Koefisien di Excel perlu dicek'
      : 'Tulisan Koefisien & Volume di Excel berbeda';
    return {
      judul,
      detail: raw,
      saran: saranDefault,
      teksPenuh: `${raw} ${saranDefault}`
    };
  }

  const detail = raw || `Jumlah koefisien pada baris ini perlu dicek ulang agar total anggarannya sesuai dengan Excel${totalTxt}.`;
  return {
    judul: 'Perlu dicek sebelum buat skrip',
    detail,
    saran: saranDefault,
    teksPenuh: `${detail} ${saranDefault}`
  };
}

function renderKotakAnomaliRamah(r, ringkas = false) {
  const info = uraikanAnomaliRamah(r);
  if (ringkas) {
    return `<div style="display:flex;flex-direction:column;gap:4px;align-items:flex-start;">
      <span class="dnc-badge dnc-badge-anomali" title="${esc(info.teksPenuh)}">Perlu Dicek</span>
      <span class="dnc-teks-kecil" style="white-space:normal;min-width:170px;max-width:250px;color:var(--warning-text);line-height:1.35;">${esc(info.judul)}. Klik Ubah untuk koreksi.</span>
    </div>`;
  }
  return `<div style="background:var(--warning-bg);border:1px solid var(--warning-border);color:var(--warning-text);border-radius:8px;padding:8px 10px;font-size:12px;line-height:1.45;min-width:240px;max-width:380px;white-space:normal;text-align:left;">
    <div style="font-weight:700;margin-bottom:3px;">⚠️ ${esc(info.judul)}</div>
    <div>${esc(info.detail)}</div>
    <div style="margin-top:4px;font-size:11px;font-weight:600;color:var(--secondary);">👉 ${esc(info.saran)}</div>
  </div>`;
}

function parseWorkbookRka(wb, namaFile) {
  const petaSat = petaNormalisasiSatuan();
  const sheetsHasil = [];
  let deteksiTahun = new Date().getFullYear() + 1;
  let deteksiOpd = '';

  wb.SheetNames.forEach(sheetName => {
    const ws = wb.Sheets[sheetName];
    if (!ws || !ws['!ref']) return;
    const rowsMeta = ws['!rows'] || [];
    const range = window.XLSX.utils.decode_range(ws['!ref']);
    const getCell = (r, c) => {
      const cell = ws[window.XLSX.utils.encode_cell({ r, c })];
      return cell ? cell.v : null;
    };

    let hdrRow = -1;
    let kodeCol = -1;
    for (let r = 0; r <= Math.min(45, range.e.r); r++) {
      for (let c = 0; c <= Math.min(6, range.e.c); c++) {
        const v = getCell(r, c);
        if (v && String(v).toUpperCase().includes('KODE REKENING')) {
          hdrRow = r;
          kodeCol = c;
          break;
        }
      }
      if (hdrRow >= 0) break;
    }
    if (hdrRow < 0) return;

    let keluaran = sheetName;
    let paguExcel = 0;
    for (let r = 0; r <= Math.min(hdrRow + 8, range.e.r); r++) {
      for (let c = 0; c <= Math.min(6, range.e.c); c++) {
        const v = String(getCell(r, c) || '').trim();
        const up = v.toUpperCase();
        if (up.includes('TAHUN ANGGARAN')) {
          const mt = v.match(/(20\d{2})/);
          if (mt) deteksiTahun = parseInt(mt[1], 10);
        }
        if (up === 'UNIT ORGANISASI' && !deteksiOpd) {
          const opdRaw = String(getCell(r, c + 1) || '').trim();
          deteksiOpd = opdRaw.includes('-') ? opdRaw.split('-').slice(1).join('-').trim() : opdRaw;
        }
        if (up.includes('KELUARAN SUB KEGIATAN')) {
          const kv = String(getCell(r, c + 1) || '').trim();
          if (kv) keluaran = kv;
        }
      }
      if (String(getCell(r, kodeCol) || '').trim() === '5') {
        const pVal = Number(getCell(r, kodeCol + 8) || 0);
        if (pVal > 0) paguExcel = pVal;
      }
    }

    let curRek = '';
    let curNamaRek = '';
    let curSubGroup = '';
    const items = [];

    for (let r = hdrRow + 3; r <= range.e.r; r++) {
      if (rowsMeta[r] && rowsMeta[r].hidden) continue;
      const kode = getCell(r, kodeCol);
      const u1 = getCell(r, kodeCol + 1);
      const u2 = getCell(r, kodeCol + 2);
      const koef = getCell(r, kodeCol + 3);
      const vol = getCell(r, kodeCol + 4);
      const sat = getCell(r, kodeCol + 5);
      const harga = getCell(r, kodeCol + 6);
      const jumlah = getCell(r, kodeCol + 8);

      if (kode !== null && String(kode).trim().startsWith('5.')) {
        const kStr = String(kode).trim();
        if (kStr.split('.').length >= 6) {
          curRek = kStr;
          curNamaRek = String(u1 || '').trim();
          curSubGroup = '';
        }
        continue;
      }

      if (u1 !== null && u2 === null && vol === null && harga === null) {
        const t = String(u1).trim();
        if (t && !t.toUpperCase().startsWith('JUMLAH')) curSubGroup = t;
        continue;
      }

      const rawItem = u2 !== null ? u2 : u1;
      const nVol = Number(vol);
      const nHrg = Number(harga);
      const nJml = Number(jumlah);
      if (rawItem !== null && nVol > 0 && nHrg > 0 && nJml > 0) {
        const rawStr = String(rawItem).trim();
        if (rawStr.toUpperCase().startsWith('JUMLAH')) continue;

        let uraian = rawStr;
        let spesifikasi = '-';
        if (/Spesifikasi\s*:/i.test(rawStr)) {
          const p = rawStr.split(/\s*Spesifikasi\s*:\s*/i);
          uraian = p[0].replace(/\s+/g, ' ').trim();
          spesifikasi = p.slice(1).join(' ').replace(/\s+/g, ' ').trim() || '-';
        } else {
          const oneLine = rawStr.replace(/\s+/g, ' ').trim();
          const mPar = oneLine.match(/^(.+?)\s*\(([^()]{4,})\)\s*$/);
          if (mPar) {
            uraian = mPar[1].trim();
            spesifikasi = mPar[2].trim();
          } else {
            const baris = rawStr.split(/\r?\n/).map(x => x.trim()).filter(Boolean);
            uraian = baris[0] || oneLine;
            spesifikasi = baris.slice(1).join(' ') || '-';
          }
        }

        const hasilKoef = pecahKoefisien(koef, nVol, sat, petaSat);
        let entryParts = hasilKoef.parts;
        let statusValidasi = 'OK';
        let catatanAnomali = '';

        if (!hasilKoef.cocok) {
          statusValidasi = 'Anomali';
          catatanAnomali = buatCatatanAnomaliRamah(koef, nVol, sat, hasilKoef);
          entryParts = [{ vol: nVol, sat: normalisasiSatuan(sat, petaSat) || 'unit' }];
        }

        const v1 = entryParts[0]?.vol || nVol;
        const s1 = entryParts[0]?.sat || normalisasiSatuan(sat, petaSat) || 'unit';
        const v2 = entryParts[1]?.vol || 0;
        const s2 = entryParts[1]?.sat || '';
        const v3 = entryParts[2]?.vol || 0;
        const s3 = entryParts[2]?.sat || '';
        const v4 = entryParts[3]?.vol || 0;
        const s4 = entryParts[3]?.sat || '';
        const calcTotal = v1 * (v2 || 1) * (v3 || 1) * (v4 || 1) * nHrg;

        items.push({
          urutan_item: items.length + 1,
          baris_excel: r + 1,
          kode_rekening: curRek,
          nama_rekening: curNamaRek,
          uraian,
          spesifikasi,
          koefisien_asli: String(koef || '').trim(),
          vol_1: v1, sat_1: s1,
          vol_2: v2, sat_2: s2,
          vol_3: v3, sat_3: s3,
          vol_4: v4, sat_4: s4,
          harga_satuan: nHrg,
          total_jumlah: Math.round(calcTotal),
          status_validasi: statusValidasi,
          catatan_anomali: catatanAnomali
        });
      }
    }

    if (items.length > 0) {
      const totalEkstrak = items.reduce((s, it) => s + it.total_jumlah, 0);
      const jmlAnomali = items.filter(it => it.status_validasi === 'Anomali').length;
      const aktName = keluaran || curSubGroup || sheetName;
      sheetsHasil.push({
        dipilih: true,
        nama_sheet: sheetName,
        nama_aktifitas: aktName,
        nama_sub_aktifitas: aktName,
        jumlah_item: items.length,
        pagu_excel: paguExcel || totalEkstrak,
        total_ekstrak: totalEkstrak,
        selisih_pagu: (paguExcel || totalEkstrak) - totalEkstrak,
        jumlah_anomali: jmlAnomali,
        items
      });
    }
  });

  return {
    nama_file_excel: namaFile,
    tahun_anggaran: deteksiTahun,
    nama_opd: deteksiOpd || 'OPD Pemda DIY',
    nama_proyek: namaFile.replace(/\.(xlsx|xls)$/i, '').replace(/[_-]+/g, ' ').trim(),
    kode_proyek: 'RKA-' + deteksiTahun + '-' + String(Date.now()).slice(-3),
    sheets: sheetsHasil
  };
}

async function tanganiFileExcel(file) {
  if (!file) return;
  const infoEl = document.getElementById('dnc-dropzone-info');
  infoEl.textContent = `Membaca file "${file.name}"...`;
  try {
    await muatSheetJs();
    const buf = await file.arrayBuffer();
    const wb = window.XLSX.read(buf, { type: 'array' });
    const hasil = parseWorkbookRka(wb, file.name);
    if (!hasil.sheets.length) {
      throw new Error('Tidak ditemukan sheet RKA dengan header "KODE REKENING" dan rincian belanja aktif.');
    }
    hasilParseSementara = hasil;
    document.getElementById('dnc-imp-kode').value = hasil.kode_proyek;
    document.getElementById('dnc-imp-tahun').value = hasil.tahun_anggaran;
    document.getElementById('dnc-imp-nama').value = hasil.nama_proyek;
    document.getElementById('dnc-imp-opd').value = hasil.nama_opd;
    renderPratinjauImpor();
    document.getElementById('dnc-panel-pratinjau-impor').classList.remove('dnc-disembunyikan');
    infoEl.textContent = `File siap: ${file.name} (${hasil.sheets.length} sheet aktif terdeteksi).`;
    tampilkanToast(`Berhasil mengekstrak ${hasil.sheets.length} kegiatan dari ${file.name}.`, 'sukses');
  } catch (e) {
    infoEl.textContent = 'Gagal membaca file Excel. Pastikan format file sesuai template RKA.';
    tampilkanToast(e.message || 'Gagal membaca file Excel.', 'error');
  }
}

function renderPratinjauImpor() {
  if (!hasilParseSementara) return;
  const sheets = hasilParseSementara.sheets;
  const aktif = sheets.filter(s => s.dipilih);
  const totItem = aktif.reduce((a, b) => a + b.jumlah_item, 0);
  const totRp = aktif.reduce((a, b) => a + b.total_ekstrak, 0);
  const totAnom = aktif.reduce((a, b) => a + b.jumlah_anomali, 0);

  document.getElementById('dnc-imp-ringkasan').innerHTML =
    `Dipilih: <strong>${aktif.length} / ${sheets.length} sheet</strong> &bull; Total Item: <strong>${totItem}</strong> &bull; Total Anggaran: <strong class="dnc-nominal">${formatRupiah(totRp)}</strong> &bull; Anomali: <strong>${totAnom}</strong>`;

  renderTabelDnc('dnc-m2-tbody-pratinjau', sheets, [
    {
      label: 'Pilih',
      render: (s, idx) => `<input type="checkbox" data-imp-cek="${idx}" ${s.dipilih ? 'checked' : ''} style="width:16px;height:16px;accent-color:#2563EB;">`
    },
    { label: 'Sheet Excel', render: s => `<strong>${esc(s.nama_sheet)}</strong>` },
    { label: 'Aktifitas / Keluaran', render: s => esc(s.nama_aktifitas) },
    { label: 'Item', render: s => esc(s.jumlah_item) },
    { label: 'Pagu Excel (Rp)', render: s => formatRupiah(s.pagu_excel) },
    { label: 'Total Ekstrak (Rp)', render: s => `<span class="dnc-nominal">${formatRupiah(s.total_ekstrak)}</span>` },
    { label: 'Selisih (Rp)', render: s => s.selisih_pagu === 0 ? '<span class="dnc-badge dnc-badge-ok">Rp 0</span>' : `<span class="dnc-badge dnc-badge-anomali">${formatRupiah(s.selisih_pagu)}</span>` },
    { label: 'Anomali', render: s => s.jumlah_anomali > 0 ? `<span class="dnc-badge dnc-badge-anomali">${s.jumlah_anomali}</span>` : '<span class="dnc-badge dnc-badge-ok">0</span>' }
  ]);

  document.querySelectorAll('[data-imp-cek]').forEach(cb => {
    cb.onchange = () => {
      const i = Number(cb.getAttribute('data-imp-cek'));
      hasilParseSementara.sheets[i].dipilih = cb.checked;
      renderPratinjauImpor();
    };
  });
}

async function simpanProyekHasilImpor(e) {
  e.preventDefault();
  if (!hasilParseSementara) return;
  const dipilih = hasilParseSementara.sheets.filter(s => s.dipilih);
  if (!dipilih.length) {
    tampilkanToast('Pilih minimal 1 sheet kegiatan untuk disimpan.', 'error');
    return;
  }

  const btn = document.getElementById('dnc-btn-simpan-impor');
  await denganLoading(btn, 'Menyimpan ke Database...', async () => {
    const kode = document.getElementById('dnc-imp-kode').value.trim();
    const nama = document.getElementById('dnc-imp-nama').value.trim();
    const opd = document.getElementById('dnc-imp-opd').value.trim();
    const tahun = Number(document.getElementById('dnc-imp-tahun').value);
    await cekUnik(COLLECTIONS.proyek_rka, 'kode_proyek', kode);

    const nowIso = new Date().toISOString();
    const proyekId = buatId('prj');
    const daftarKeg = [];
    const daftarRincian = [];

    dipilih.forEach(s => {
      const kegId = buatId('keg');
      daftarKeg.push({
        id: kegId, dibuat: nowIso, proyek_id: proyekId,
        nama_sheet: s.nama_sheet, nama_aktifitas: s.nama_aktifitas, nama_sub_aktifitas: s.nama_sub_aktifitas,
        jumlah_item: s.jumlah_item, pagu_excel: s.pagu_excel, total_ekstrak: s.total_ekstrak,
        selisih_pagu: s.selisih_pagu, jumlah_anomali: s.jumlah_anomali
      });
      s.items.forEach(it => {
        daftarRincian.push({
          ...it, id: buatId('rnc'), dibuat: nowIso, proyek_id: proyekId, kegiatan_id: kegId
        });
      });
    });

    const proyekDoc = {
      id: proyekId, dibuat: nowIso, kode_proyek: kode, nama_proyek: nama, nama_opd: opd,
      tahun_anggaran: tahun, nama_file_excel: hasilParseSementara.nama_file_excel,
      total_kegiatan: daftarKeg.length,
      total_item: daftarRincian.length,
      total_anomali: daftarRincian.filter(r => r.status_validasi === 'Anomali').length,
      total_anggaran: daftarRincian.reduce((a, b) => a + b.total_jumlah, 0),
      dibuat_oleh: penggunaAktif.id
    };

    await dbCreate(COLLECTIONS.proyek_rka, proyekDoc, proyekId);
    await dbBatchCreate(COLLECTIONS.kegiatan_rka, daftarKeg);
    await dbBatchCreate(COLLECTIONS.rincian_belanja, daftarRincian);

    hasilParseSementara = null;
    document.getElementById('dnc-panel-pratinjau-impor').classList.add('dnc-disembunyikan');
    document.getElementById('dnc-input-file-excel').value = '';
    document.getElementById('dnc-dropzone-info').textContent = 'Mendukung format .xlsx multi-sheet dengan deteksi otomatis KODE REKENING, uraian, spesifikasi, dan koefisien.';

    tandaiPerluMuatUlang();
    await muatMenuM2(true);
    tampilkanToast(`Proyek "${nama}" (${daftarRincian.length} item) berhasil disimpan.`, 'sukses');
  });
}

async function muatMenuM2(paksa = false) {
  if (!sudahDimuat['DNC-M2'] || paksa) {
    await muatDataDasar();
    sudahDimuat['DNC-M2'] = true;
  }
  const tahunUnik = [...new Set(stateMemori.proyek_rka.map(p => p.tahun_anggaran))].sort((a, b) => b - a);
  const opdUnik = [...new Set(stateMemori.proyek_rka.map(p => p.nama_opd))].sort();
  const selThn = document.getElementById('dnc-m2-filter-tahun');
  const selOpd = document.getElementById('dnc-m2-filter-opd');
  const thnVal = selThn.value;
  const opdVal = selOpd.value;
  selThn.innerHTML = '<option value="">Semua Tahun</option>' + tahunUnik.map(t => `<option value="${esc(t)}">${esc(t)}</option>`).join('');
  selOpd.innerHTML = '<option value="">Semua OPD</option>' + opdUnik.map(o => `<option value="${esc(o)}">${esc(o)}</option>`).join('');
  selThn.value = thnVal;
  selOpd.value = opdVal;
  renderDaftarProyekM2();
}

function renderDaftarProyekM2() {
  const q = teks(document.getElementById('dnc-m2-cari').value).trim();
  const thn = document.getElementById('dnc-m2-filter-tahun').value;
  const opd = document.getElementById('dnc-m2-filter-opd').value;

  const filtered = stateMemori.proyek_rka.filter(p => {
    if (thn && String(p.tahun_anggaran) !== thn) return false;
    if (opd && p.nama_opd !== opd) return false;
    if (q && !(teks(p.kode_proyek).includes(q) || teks(p.nama_proyek).includes(q) || teks(p.nama_file_excel).includes(q))) return false;
    return true;
  });

  renderTabelDnc('dnc-m2-tbody-proyek', filtered, [
    { label: 'Kode Proyek', render: p => `<span class="dnc-mono">${esc(p.kode_proyek)}</span>` },
    { label: 'Nama Proyek & File', render: p => `<strong>${esc(p.nama_proyek)}</strong><span class="dnc-teks-kecil">${esc(p.nama_file_excel)}</span>` },
    { label: 'OPD', render: p => esc(p.nama_opd) },
    { label: 'Tahun', render: p => esc(p.tahun_anggaran) },
    { label: 'Kegiatan / Item', render: p => `${p.total_kegiatan} keg &bull; ${p.total_item} item` },
    { label: 'Anomali', render: p => p.total_anomali > 0 ? `<span class="dnc-badge dnc-badge-anomali">${p.total_anomali}</span>` : '<span class="dnc-badge dnc-badge-ok">0</span>' },
    { label: 'Total Anggaran', render: p => `<span class="dnc-nominal">${formatRupiah(p.total_anggaran)}</span>` },
    {
      label: 'Aksi', aksi: true,
      render: p => `<div class="dnc-tombol-aksi-grup">
        <button type="button" class="dnc-tombol dnc-tombol-sekunder dnc-tombol-kecil" data-m2-edit="${esc(p.id)}">Ubah</button>
        <button type="button" class="dnc-tombol dnc-tombol-utama dnc-tombol-kecil" data-m2-audit="${esc(p.id)}">Audit</button>
        <button type="button" class="dnc-tombol dnc-tombol-bahaya dnc-tombol-kecil" data-m2-hapus="${esc(p.id)}">Hapus</button>
      </div>`
    }
  ]);

  document.querySelectorAll('[data-m2-edit]').forEach(btn => {
    btn.onclick = () => {
      const p = stateMemori.proyek_rka.find(x => x.id === btn.getAttribute('data-m2-edit'));
      if (!p) return;
      bukaModalFormDnc({
        judul: 'Ubah Metadata Proyek RKA',
        nilaiAwal: p,
        fields: [
          { name: 'kode_proyek', label: 'Kode Proyek', required: true },
          { name: 'nama_proyek', label: 'Nama Proyek RKA', required: true },
          { name: 'nama_opd', label: 'Nama OPD', required: true },
          { name: 'tahun_anggaran', label: 'Tahun Anggaran', type: 'number', required: true }
        ],
        onSimpan: async d => {
          await cekUnik(COLLECTIONS.proyek_rka, 'kode_proyek', d.kode_proyek, p.id);
          await dbUpdate(COLLECTIONS.proyek_rka, p.id, d);
          tandaiPerluMuatUlang();
          await muatMenuM2(true);
          tampilkanToast('Metadata proyek berhasil diperbarui.', 'sukses');
        }
      });
    };
  });

  document.querySelectorAll('[data-m2-audit]').forEach(btn => {
    btn.onclick = async () => {
      const pid = btn.getAttribute('data-m2-audit');
      await bukaMenu('DNC-M3');
      document.getElementById('dnc-m3-filter-proyek').value = pid;
      isiFilterKegiatanM3();
      renderTabelRincianM3();
    };
  });

  document.querySelectorAll('[data-m2-hapus]').forEach(btn => {
    btn.onclick = async () => {
      const p = stateMemori.proyek_rka.find(x => x.id === btn.getAttribute('data-m2-hapus'));
      if (!p) return;
      const setuju = await bukaKonfirmasi(
        `Hapus proyek <strong>${esc(p.nama_proyek)}</strong> beserta seluruh kegiatan, rincian belanja, dan riwayat generate terkait?`
      );
      if (!setuju) return;
      await denganLoading(btn, 'Menghapus...', async () => {
        const kegIds = stateMemori.kegiatan_rka.filter(k => k.proyek_id === p.id).map(k => k.id);
        const rncIds = stateMemori.rincian_belanja.filter(r => r.proyek_id === p.id).map(r => r.id);
        const riwList = await dbList(COLLECTIONS.riwayat_generate, { where: [['proyek_id', '==', p.id]] });
        await dbBatchDelete(COLLECTIONS.rincian_belanja, rncIds);
        await dbBatchDelete(COLLECTIONS.kegiatan_rka, kegIds);
        await dbBatchDelete(COLLECTIONS.riwayat_generate, riwList.map(x => x.id));
        await dbDelete(COLLECTIONS.proyek_rka, p.id);
        tandaiPerluMuatUlang();
        await muatMenuM2(true);
        tampilkanToast('Proyek RKA dan seluruh data turunannya berhasil dihapus.', 'sukses');
      });
    };
  });
}

// ===== BLOK: DNC_M3_AUDIT_RINCIAN =====
async function sinkronAgregat(proyekId, kegiatanId) {
  const rncKeg = stateMemori.rincian_belanja.filter(r => r.kegiatan_id === kegiatanId);
  const keg = stateMemori.kegiatan_rka.find(k => k.id === kegiatanId);
  if (keg) {
    const totalEkstrak = rncKeg.reduce((s, r) => s + Number(r.total_jumlah || 0), 0);
    const jmlAnom = rncKeg.filter(r => r.status_validasi === 'Anomali').length;
    const patchKeg = {
      jumlah_item: rncKeg.length,
      total_ekstrak: totalEkstrak,
      selisih_pagu: Number(keg.pagu_excel || 0) - totalEkstrak,
      jumlah_anomali: jmlAnom
    };
    await dbUpdate(COLLECTIONS.kegiatan_rka, kegiatanId, patchKeg);
    Object.assign(keg, patchKeg);
  }

  const rncPrj = stateMemori.rincian_belanja.filter(r => r.proyek_id === proyekId);
  const kegPrj = stateMemori.kegiatan_rka.filter(k => k.proyek_id === proyekId);
  const prj = stateMemori.proyek_rka.find(p => p.id === proyekId);
  if (prj) {
    const patchPrj = {
      total_kegiatan: kegPrj.length,
      total_item: rncPrj.length,
      total_anomali: rncPrj.filter(r => r.status_validasi === 'Anomali').length,
      total_anggaran: rncPrj.reduce((s, r) => s + Number(r.total_jumlah || 0), 0)
    };
    await dbUpdate(COLLECTIONS.proyek_rka, proyekId, patchPrj);
    Object.assign(prj, patchPrj);
  }
  tandaiPerluMuatUlang(['DNC-M1', 'DNC-M2', 'DNC-M4']);
}

async function muatMenuM3(paksa = false) {
  if (!sudahDimuat['DNC-M3'] || paksa) {
    await muatDataDasar();
    sudahDimuat['DNC-M3'] = true;
  }
  isiOpsiFilterProyek('dnc-m3-filter-proyek', stateMemori.proyek_rka.length ? null : 'Belum ada proyek');
  isiFilterKegiatanM3();
  renderTabelRincianM3();
}

function isiFilterKegiatanM3() {
  const pid = document.getElementById('dnc-m3-filter-proyek').value;
  const selKeg = document.getElementById('dnc-m3-filter-kegiatan');
  const valLama = selKeg.value;
  const kegList = stateMemori.kegiatan_rka.filter(k => k.proyek_id === pid);
  selKeg.innerHTML = '<option value="">Semua Kegiatan</option>' + kegList.map(k =>
    `<option value="${esc(k.id)}">${esc(k.nama_sheet)} (${k.jumlah_item} item)</option>`
  ).join('');
  if (valLama && kegList.some(k => k.id === valLama)) selKeg.value = valLama;
  document.getElementById('dnc-m3-btn-edit-kegiatan').classList.toggle('dnc-disembunyikan', !selKeg.value);
}

function formatKoefItem(r) {
  const arr = [];
  if (r.vol_1) arr.push(`<strong>${r.vol_1}</strong> ${esc(r.sat_1)}`);
  if (r.vol_2) arr.push(`<strong>${r.vol_2}</strong> ${esc(r.sat_2)}`);
  if (r.vol_3) arr.push(`<strong>${r.vol_3}</strong> ${esc(r.sat_3)}`);
  if (r.vol_4) arr.push(`<strong>${r.vol_4}</strong> ${esc(r.sat_4)}`);
  return arr.join(' × ');
}

function renderTabelRincianM3() {
  const pid = document.getElementById('dnc-m3-filter-proyek').value;
  const kid = document.getElementById('dnc-m3-filter-kegiatan').value;
  const st = document.getElementById('dnc-m3-filter-status').value;
  const q = teks(document.getElementById('dnc-m3-cari').value).trim();

  document.getElementById('dnc-m3-btn-edit-kegiatan').classList.toggle('dnc-disembunyikan', !kid);

  const filtered = stateMemori.rincian_belanja.filter(r => {
    if (pid && r.proyek_id !== pid) return false;
    if (kid && r.kegiatan_id !== kid) return false;
    if (st && r.status_validasi !== st) return false;
    if (q && !(teks(r.kode_rekening).includes(q) || teks(r.uraian).includes(q) || teks(r.spesifikasi).includes(q))) return false;
    return true;
  }).sort((a, b) => (a.urutan_item || 0) - (b.urutan_item || 0));

  const totRp = filtered.reduce((s, r) => s + Number(r.total_jumlah || 0), 0);
  const jmlAnom = filtered.filter(r => r.status_validasi === 'Anomali').length;
  const ringkasanEl = document.getElementById('dnc-m3-ringkasan');
  if (!pid) {
    ringkasanEl.innerHTML = 'Belum ada proyek RKA terpilih. Impor Excel terlebih dahulu di menu <strong>Proyek &amp; Impor Excel</strong>.';
  } else {
    const kegObj = kid ? stateMemori.kegiatan_rka.find(k => k.id === kid) : null;
    const infoAkt = kegObj ? `<br><span class="dnc-teks-kecil">Aktifitas PANGRIPTA: <strong>${esc(kegObj.nama_aktifitas)}</strong> | Sub Aktifitas: <strong>${esc(kegObj.nama_sub_aktifitas)}</strong></span>` : '';
    ringkasanEl.innerHTML = `Menampilkan <strong>${filtered.length}</strong> rincian &bull; Total: <strong class="dnc-nominal">${formatRupiah(totRp)}</strong> &bull; Anomali: <strong>${jmlAnom}</strong>${infoAkt}`;
  }

  const petaKeg = Object.fromEntries(stateMemori.kegiatan_rka.map(k => [k.id, k.nama_sheet]));
  renderTabelDnc('dnc-m3-tbody-rincian', filtered, [
    { label: 'No', render: (r, idx) => idx + 1 },
    { label: 'Kegiatan', render: r => esc(petaKeg[r.kegiatan_id] || '-') },
    { label: 'Kode Rekening', render: r => `<span class="dnc-mono">${esc(r.kode_rekening)}</span><span class="dnc-teks-kecil">${esc(r.nama_rekening)}</span>` },
    { label: 'Uraian & Spesifikasi', render: r => `<strong>${esc(r.uraian)}</strong><span class="dnc-teks-kecil">${esc(r.spesifikasi || '-')}</span>` },
    { label: 'Vol & Satuan (1–4)', render: r => `${formatKoefItem(r)}<span class="dnc-teks-kecil">Asli: ${esc(r.koefisien_asli || '-')}</span>` },
    { label: 'Harga Satuan', render: r => formatRupiah(r.harga_satuan) },
    { label: 'Total Jumlah', render: r => `<span class="dnc-nominal">${formatRupiah(r.total_jumlah)}</span>` },
    {
      label: 'Status',
      render: r => r.status_validasi === 'Anomali'
        ? renderKotakAnomaliRamah(r, true)
        : '<span class="dnc-badge dnc-badge-ok">OK</span>'
    },
    {
      label: 'Aksi', aksi: true,
      render: r => `<div class="dnc-tombol-aksi-grup">
        <button type="button" class="dnc-tombol dnc-tombol-sekunder dnc-tombol-kecil" data-m3-edit="${esc(r.id)}">Ubah</button>
        <button type="button" class="dnc-tombol dnc-tombol-bahaya dnc-tombol-kecil" data-m3-hapus="${esc(r.id)}">Hapus</button>
      </div>`
    }
  ]);

  document.querySelectorAll('[data-m3-edit]').forEach(btn => {
    btn.onclick = () => {
      const it = stateMemori.rincian_belanja.find(r => r.id === btn.getAttribute('data-m3-edit'));
      if (it) bukaModalRincian(it);
    };
  });

  document.querySelectorAll('[data-m3-hapus]').forEach(btn => {
    btn.onclick = async () => {
      const it = stateMemori.rincian_belanja.find(r => r.id === btn.getAttribute('data-m3-hapus'));
      if (!it) return;
      const ok = await bukaKonfirmasi(`Hapus rincian <strong>${esc(it.uraian)}</strong> (${formatRupiah(it.total_jumlah)})?`);
      if (!ok) return;
      await dbDelete(COLLECTIONS.rincian_belanja, it.id);
      stateMemori.rincian_belanja = stateMemori.rincian_belanja.filter(x => x.id !== it.id);
      await sinkronAgregat(it.proyek_id, it.kegiatan_id);
      renderTabelRincianM3();
      tampilkanToast('Rincian belanja berhasil dihapus.', 'sukses');
    };
  });
}

function bukaModalRincian(itemEdit = null) {
  const pid = itemEdit ? itemEdit.proyek_id : document.getElementById('dnc-m3-filter-proyek').value;
  if (!pid) {
    tampilkanToast('Pilih Proyek RKA terlebih dahulu.', 'error');
    return;
  }
  const kegList = stateMemori.kegiatan_rka.filter(k => k.proyek_id === pid);
  if (!kegList.length) {
    tampilkanToast('Proyek ini belum memiliki kegiatan.', 'error');
    return;
  }
  const defaultKegId = itemEdit ? itemEdit.kegiatan_id : (document.getElementById('dnc-m3-filter-kegiatan').value || kegList[0].id);

  const isAnomaliEdit = itemEdit && itemEdit.status_validasi === 'Anomali';
  const infoAnomali = isAnomaliEdit ? uraikanAnomaliRamah(itemEdit) : null;
  const nilaiModal = itemEdit
    ? { ...itemEdit, catatan_anomali: isAnomaliEdit ? infoAnomali.detail : (itemEdit.catatan_anomali || '') }
    : { kegiatan_id: defaultKegId, vol_1: 1, sat_1: 'unit', vol_2: 0, vol_3: 0, vol_4: 0, status_validasi: 'OK' };
  const bannerPanduan = isAnomaliEdit
    ? `<strong>⚠️ Kenapa baris ini perlu dicek?</strong><br>${esc(infoAnomali.detail)}<br><br>` +
      `<strong>Cara membereskannya (3 langkah mudah):</strong><br>` +
      `1. Periksa kolom <strong>Volume 1–4</strong> &amp; <strong>Satuan</strong> di bawah (biarkan seperti sekarang jika memang sudah pas, atau pecah misalnya <em>1 paket × 2 kali</em>).<br>` +
      `2. Pastikan perkalian volume × harga satuan menghasilkan <strong>${esc(formatRupiah(itemEdit.total_jumlah))}</strong>.<br>` +
      `3. Ubah <strong>Status Validasi</strong> di bagian bawah menjadi <strong>OK</strong>, lalu klik <strong>Simpan</strong>.`
    : '';

  bukaModalFormDnc({
    judul: itemEdit ? 'Ubah & Verifikasi Rincian Belanja' : 'Tambah Rincian Belanja',
    infoBanner: bannerPanduan,
    nilaiAwal: nilaiModal,
    fields: [
      { name: 'kegiatan_id', label: 'Kegiatan / Sheet', type: 'select', required: true, options: kegList.map(k => ({ value: k.id, label: k.nama_sheet })) },
      { name: 'kode_rekening', label: 'Kode Rekening', required: true, placeholder: '5.1.02.01.01.0026' },
      { name: 'nama_rekening', label: 'Nama Rekening', required: true },
      { name: 'uraian', label: 'Uraian', required: true },
      { name: 'spesifikasi', label: 'Spesifikasi', type: 'textarea' },
      { name: 'vol_1', label: 'Volume 1', type: 'number', step: 'any', min: 0.01, required: true },
      { name: 'sat_1', label: 'Satuan 1', required: true, placeholder: 'buah / unit / orang / rim' },
      { name: 'vol_2', label: 'Volume 2 (0 jika kosong)', type: 'number', step: 'any', min: 0 },
      { name: 'sat_2', label: 'Satuan 2', placeholder: 'hari / kali' },
      { name: 'vol_3', label: 'Volume 3 (0 jika kosong)', type: 'number', step: 'any', min: 0 },
      { name: 'sat_3', label: 'Satuan 3', placeholder: 'kali' },
      { name: 'vol_4', label: 'Volume 4 (0 jika kosong)', type: 'number', step: 'any', min: 0 },
      { name: 'sat_4', label: 'Satuan 4' },
      { name: 'harga_satuan', label: 'Harga Satuan (Rp)', type: 'number', min: 1, required: true },
      {
        name: 'status_validasi',
        label: 'Status Validasi',
        type: 'select',
        options: [
          { value: 'OK', label: 'OK (Sudah Benar & Siap Entri)' },
          { value: 'Anomali', label: 'Anomali (Masih Perlu Dicek)' }
        ],
        required: true
      },
      { name: 'catatan_anomali', label: 'Catatan Pemeriksaan (Otomatis hilang jika status OK)', type: 'textarea' }
    ],
    onSimpan: async d => {
      if (d.vol_1 <= 0 || d.harga_satuan <= 0) throw new Error('Volume 1 dan Harga Satuan harus lebih dari 0.');
      const total = Math.round(d.vol_1 * (d.vol_2 || 1) * (d.vol_3 || 1) * (d.vol_4 || 1) * d.harga_satuan);
      const payload = {
        ...d,
        proyek_id: pid,
        total_jumlah: total,
        catatan_anomali: d.status_validasi === 'OK' ? '' : (d.catatan_anomali || '')
      };
      if (itemEdit) {
        await dbUpdate(COLLECTIONS.rincian_belanja, itemEdit.id, payload);
        Object.assign(itemEdit, payload);
        await sinkronAgregat(pid, itemEdit.kegiatan_id);
        if (itemEdit.kegiatan_id !== d.kegiatan_id) await sinkronAgregat(pid, d.kegiatan_id);
        tampilkanToast('Rincian belanja berhasil diperbarui.', 'sukses');
      } else {
        const urutan = stateMemori.rincian_belanja.filter(r => r.kegiatan_id === d.kegiatan_id).length + 1;
        const baru = await dbCreate(COLLECTIONS.rincian_belanja, { ...payload, urutan_item: urutan, baris_excel: 0, koefisien_asli: 'Input Manual' });
        stateMemori.rincian_belanja.push(baru);
        await sinkronAgregat(pid, d.kegiatan_id);
        tampilkanToast('Rincian belanja baru berhasil ditambahkan.', 'sukses');
      }
      renderTabelRincianM3();
      if (!document.getElementById('sec-DNC-M1').classList.contains('dnc-disembunyikan')) await renderDashboardM1();
    }
  });
}

function bukaModalEditKegiatanM3() {
  const kid = document.getElementById('dnc-m3-filter-kegiatan').value;
  const keg = stateMemori.kegiatan_rka.find(k => k.id === kid);
  if (!keg) return;
  bukaModalFormDnc({
    judul: 'Ubah Aktifitas & Sub Aktifitas PANGRIPTA',
    nilaiAwal: keg,
    fields: [
      { name: 'nama_sheet', label: 'Nama Sheet', required: true },
      { name: 'nama_aktifitas', label: 'Nama Aktifitas (Dropdown PANGRIPTA)', required: true },
      { name: 'nama_sub_aktifitas', label: 'Nama Sub Aktifitas (Dropdown PANGRIPTA)', required: true },
      { name: 'pagu_excel', label: 'Pagu Kontrol Excel (Rp)', type: 'number', min: 0, required: true }
    ],
    onSimpan: async d => {
      const selisih = Number(d.pagu_excel || 0) - Number(keg.total_ekstrak || 0);
      await dbUpdate(COLLECTIONS.kegiatan_rka, keg.id, { ...d, selisih_pagu: selisih });
      Object.assign(keg, d, { selisih_pagu: selisih });
      tandaiPerluMuatUlang(['DNC-M1', 'DNC-M4']);
      isiFilterKegiatanM3();
      renderTabelRincianM3();
      tampilkanToast('Nama Aktifitas & Sub Aktifitas berhasil diperbarui.', 'sukses');
    }
  });
}

async function eksporExcelKontrolM3() {
  const pid = document.getElementById('dnc-m3-filter-proyek').value;
  if (!pid) { tampilkanToast('Pilih Proyek RKA terlebih dahulu.', 'error'); return; }
  const btn = document.getElementById('dnc-m3-btn-ekspor');
  await denganLoading(btn, 'Menyiapkan Excel...', async () => {
    const XLSX = await muatSheetJs();
    const prj = stateMemori.proyek_rka.find(p => p.id === pid);
    const kegs = stateMemori.kegiatan_rka.filter(k => k.proyek_id === pid);
    const rncs = stateMemori.rincian_belanja.filter(r => r.proyek_id === pid);
    const petaKeg = Object.fromEntries(kegs.map(k => [k.id, k]));

    const wsRekap = XLSX.utils.json_to_sheet(kegs.map((k, i) => ({
      No: i + 1, Sheet: k.nama_sheet, Aktifitas: k.nama_aktifitas, Sub_Aktifitas: k.nama_sub_aktifitas,
      Jumlah_Item: k.jumlah_item, Pagu_Excel: k.pagu_excel, Total_Ekstrak: k.total_ekstrak,
      Selisih: k.selisih_pagu, Anomali: k.jumlah_anomali
    })));

    const wsMaster = XLSX.utils.json_to_sheet(rncs.map((r, i) => ({
      No: i + 1, Sheet: petaKeg[r.kegiatan_id]?.nama_sheet || '', Baris_Excel: r.baris_excel || '',
      Aktifitas: petaKeg[r.kegiatan_id]?.nama_aktifitas || '', Sub_Aktifitas: petaKeg[r.kegiatan_id]?.nama_sub_aktifitas || '',
      Kode_Rekening: r.kode_rekening, Nama_Rekening: r.nama_rekening, Uraian: r.uraian, Spesifikasi: r.spesifikasi,
      Vol_1: r.vol_1, Sat_1: r.sat_1, Vol_2: r.vol_2 || '', Sat_2: r.sat_2 || '',
      Vol_3: r.vol_3 || '', Sat_3: r.sat_3 || '', Vol_4: r.vol_4 || '', Sat_4: r.sat_4 || '',
      Harga_Satuan: r.harga_satuan, Total_Jumlah: r.total_jumlah, Status: r.status_validasi,
      Catatan: r.status_validasi === 'Anomali' ? uraikanAnomaliRamah(r).teksPenuh : (r.catatan_anomali || '')
    })));

    const anom = rncs.filter(r => r.status_validasi === 'Anomali');
    const wsAnom = XLSX.utils.json_to_sheet(anom.length ? anom.map((r, i) => ({
      No: i + 1, Sheet: petaKeg[r.kegiatan_id]?.nama_sheet || '', Baris: r.baris_excel || '',
      Kode_Rekening: r.kode_rekening, Uraian: r.uraian, Koefisien_Asli: r.koefisien_asli,
      Total_Jumlah: r.total_jumlah, Penjelasan_Anomali: uraikanAnomaliRamah(r).teksPenuh
    })) : [{ Info: 'Tidak ada data bermasalah. Semua rincian sudah cocok.' }]);

    const wbOut = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wbOut, wsRekap, '1_REKAP_PROGRES');
    XLSX.utils.book_append_sheet(wbOut, wsMaster, '2_MASTER_SIAP_ENTRI');
    XLSX.utils.book_append_sheet(wbOut, wsAnom, '3_CEK_ANOMALI');
    const namaBersih = (prj?.kode_proyek || 'RKA').replace(/[^a-zA-Z0-9_-]/g, '_');
    XLSX.writeFile(wbOut, `${namaBersih}_KONTROL_ENTRI.xlsx`);
    tampilkanToast('File Excel kontrol berhasil diunduh.', 'sukses');
  });
}

// ===== BLOK: DNC_M4_GENERATOR =====
let kodeJsTerakhir = '';
let namaFileJsTerakhir = 'panel_bantu_rka.js';

function buatPetaAliasSatuan() {
  const aliases = {
    'per tayang': ['per tayang', 'tayang', 'kali'],
    orang: ['orang', 'org', 'ok'],
    buah: ['buah', 'bh'],
    meter: ['meter', 'm'],
    lembar: ['lembar', 'lbr'],
    hari: ['hari', 'hr'],
    unit: ['unit'],
    paket: ['paket', 'pkt'],
    kali: ['kali'],
    rim: ['rim'],
    set: ['set'],
    kegiatan: ['kegiatan'],
    kelompok: ['kelompok']
  };
  stateMemori.kamus_satuan.forEach(k => {
    const key = teks(k.satuan_baku).trim();
    const list = String(k.daftar_alias || '').split(',').map(x => x.trim()).filter(Boolean);
    if (key && list.length) aliases[key] = [...new Set([key, ...list])];
  });
  return aliases;
}

function bangunTemplatePanelBantuJs({ judulPaket, storageKey, simpanProgres, daftarKegiatanData, unitAliases }) {
  const jsonKeg = JSON.stringify(daftarKegiatanData, null, 2);
  const jsonAlias = JSON.stringify(unitAliases);
  const isMulti = daftarKegiatanData.length > 1;

  return [
    '// Penata Layanan Operasional Bidang Pengembangan Destinasi Pariwisata',
    '(() => {',
    '  // =========================================================================',
    '  // PANEL BANTU SEMI-AUTO-FILL PANGRIPTA (MANTINE v7 - HUMAN-IN-THE-LOOP)',
    '  // Paket: ' + judulPaket,
    '  // Aman: Tidak pernah mengklik tombol Simpan otomatis.',
    '  // =========================================================================',
    '  const PANEL_ID = "dnc-pangripta-helper-gen";',
    '  const STORAGE_KEY = ' + JSON.stringify(storageKey) + ';',
    '  const SIMPAN_PROGRES = ' + (simpanProgres ? 'true' : 'false') + ';',
    '  const UNIT_ALIASES = ' + jsonAlias + ';',
    '  const KEGIATAN_LIST = ' + jsonKeg + ';',
    '',
    '  ["dnc-pangripta-helper-v1", "dnc-pangripta-helper-v2", PANEL_ID].forEach((id) => {',
    '    const old = document.getElementById(id);',
    '    if (old) old.remove();',
    '  });',
    '',
    '  let doneMap = {};',
    '  if (SIMPAN_PROGRES) {',
    '    try { doneMap = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}"); } catch (e) { doneMap = {}; }',
    '  }',
    '  let curKegIdx = 0;',
    '  let curItemIdx = 0;',
    '',
    '  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));',
    '  const fmtRp = (n) => "Rp " + Number(n || 0).toLocaleString("id-ID");',
    '  const keyDone = (kIdx, itemId) => kIdx + "_" + itemId;',
    '  const saveDone = () => { if (SIMPAN_PROGRES) { try { localStorage.setItem(STORAGE_KEY, JSON.stringify(doneMap)); } catch (e) {} } };',
    '',
    '  function isVisible(el) {',
    '    if (!el || el.closest("#" + PANEL_ID)) return false;',
    '    const st = window.getComputedStyle(el);',
    '    if (st.display === "none" || st.visibility === "hidden" || st.opacity === "0") return false;',
    '    const r = el.getBoundingClientRect();',
    '    return r.width > 0 && r.height > 0;',
    '  }',
    '',
    '  function getDrawerRoot() {',
    '    const drawers = Array.from(document.querySelectorAll("section.mantine-Drawer-content, [role=\'dialog\'].mantine-Drawer-content"));',
    '    const m = drawers.find((el) => isVisible(el) && (el.textContent || "").includes("Tambah Rincian"));',
    '    if (m) return m;',
    '    return Array.from(document.querySelectorAll("[role=\'dialog\']")).find((el) => isVisible(el) && !el.closest("#" + PANEL_ID) && (el.textContent || "").includes("Tambah Rincian")) || null;',
    '  }',
    '',
    '  async function typeText(el, val, doBlur = true) {',
    '    if (!el) return false;',
    '    const strVal = val === null || val === undefined ? "" : String(val);',
    '    el.scrollIntoView({ block: "nearest" });',
    '    el.focus();',
    '    await sleep(30);',
    '    try {',
    '      if (typeof el.select === "function") el.select();',
    '      document.execCommand("selectAll", false, null);',
    '      if (strVal === "") document.execCommand("delete", false, null);',
    '      else if (!document.execCommand("insertText", false, strVal)) throw new Error("fb");',
    '    } catch (e) {',
    '      const proto = el.tagName === "TEXTAREA" ? window.HTMLTextAreaElement.prototype : window.HTMLInputElement.prototype;',
    '      const setter = Object.getOwnPropertyDescriptor(proto, "value")?.set;',
    '      const prev = el.value;',
    '      if (setter) setter.call(el, strVal); else el.value = strVal;',
    '      if (el._valueTracker) el._valueTracker.setValue(prev);',
    '      el.dispatchEvent(new InputEvent("input", { bubbles: true, data: strVal, inputType: "insertText" }));',
    '      el.dispatchEvent(new Event("change", { bubbles: true }));',
    '    }',
    '    await sleep(50);',
    '    if (doBlur) { el.blur(); await sleep(40); }',
    '    return true;',
    '  }',
    '',
    '  function fireClick(el) {',
    '    if (!el) return;',
    '    el.scrollIntoView({ block: "nearest" });',
    '    ["pointerdown", "mousedown", "mouseup", "click"].forEach((ev) => {',
    '      el.dispatchEvent(new MouseEvent(ev, { bubbles: true, cancelable: true, view: window }));',
    '    });',
    '  }',
    '',
    '  function getSelectHiddenValue(inputEl) {',
    '    if (!inputEl) return "";',
    '    const w = inputEl.closest(".mantine-Select-root");',
    '    return (w && w.nextElementSibling && w.nextElementSibling.type === "hidden") ? (w.nextElementSibling.value || "") : "";',
    '  }',
    '',
    '  function getNumberInputByLabel(root, labelRegex, allowDisabled = false) {',
    '    const labels = Array.from(root.querySelectorAll("label.mantine-NumberInput-label, label"));',
    '    for (const lbl of labels) {',
    '      const clean = (lbl.textContent || "").replace(/\\*/g, "").trim();',
    '      if (labelRegex.test(clean) && lbl.htmlFor) {',
    '        const inp = document.getElementById(lbl.htmlFor);',
    '        if (inp && (allowDisabled || !inp.disabled)) return inp;',
    '      }',
    '    }',
    '    return null;',
    '  }',
    '',
    '  async function waitUntilEnabled(getterFn, timeoutMs = 4500) {',
    '    const start = Date.now();',
    '    while (Date.now() - start < timeoutMs) {',
    '      const el = getterFn();',
    '      if (el && !el.disabled && el.getAttribute("data-disabled") !== "true") return el;',
    '      await sleep(150);',
    '    }',
    '    return getterFn();',
    '  }',
    '',
    '  function getListboxOptions(inputEl) {',
    '    const ctrlId = inputEl.getAttribute("aria-controls");',
    '    if (ctrlId) {',
    '      const lb = document.getElementById(ctrlId);',
    '      if (lb && isVisible(lb)) return Array.from(lb.querySelectorAll("[role=\'option\'], .mantine-Select-option, .mantine-Combobox-option")).filter(isVisible);',
    '    }',
    '    return Array.from(document.querySelectorAll(".mantine-Select-dropdown [role=\'option\'], .mantine-Combobox-dropdown [role=\'option\']")).filter(isVisible);',
    '  }',
    '',
    '  async function selectMantineOption(inputEl, keywords, exactPreferred = false, skipIfMatch = false, waitOptsMs = 1400, fallbackFirst = false) {',
    '    if (!inputEl) return { ok: false, msg: "Input tidak ditemukan" };',
    '    if (inputEl.disabled || inputEl.getAttribute("data-disabled") === "true") return { ok: false, msg: "Masih terkunci (disabled)" };',
    '    const kwList = Array.isArray(keywords) ? keywords.filter(Boolean) : [keywords];',
    '    const primaryKw = String(kwList[0] || "").trim();',
    '    const curVal = (inputEl.value || "").trim().toLowerCase();',
    '    const hidVal = getSelectHiddenValue(inputEl);',
    '    if (skipIfMatch && curVal && hidVal !== "" && (curVal.includes(primaryKw.toLowerCase()) || (fallbackFirst && (curVal === "-" || curVal.length > 0)))) {',
    '      return { ok: true, msg: inputEl.value.trim().slice(0, 34) + " (ok)" };',
    '    }',
    '    fireClick(inputEl);',
    '    inputEl.focus();',
    '    const t0 = Date.now();',
    '    while (Date.now() - t0 < waitOptsMs) {',
    '      if (getListboxOptions(inputEl).length > 0) break;',
    '      await sleep(160);',
    '    }',
    '    const findMatch = (opts, kw) => {',
    '      const k = String(kw).trim().toLowerCase();',
    '      if (!k) return null;',
    '      if (exactPreferred || k === "-") {',
    '        const ex = opts.find((o) => (o.textContent || "").trim().toLowerCase() === k);',
    '        if (ex) return ex;',
    '        if (k !== "-") {',
    '          const st = opts.find((o) => { const t = (o.textContent || "").trim().toLowerCase(); return t.startsWith(k + " ") || t.startsWith(k + "/") || t.startsWith(k + "("); });',
    '          if (st) return st;',
    '        }',
    '      }',
    '      return opts.find((o) => (o.textContent || "").toLowerCase().includes(k)) || null;',
    '    };',
    '    let initialOpts = getListboxOptions(inputEl);',
    '    for (const kw of kwList) {',
    '      const direct = findMatch(initialOpts, kw);',
    '      if (direct) {',
    '        fireClick(direct);',
    '        await sleep(240);',
    '        return { ok: true, msg: (direct.textContent || "").trim().slice(0, 38) };',
    '      }',
    '    }',
    '    if (fallbackFirst && initialOpts.length > 0) {',
    '      const dashOpt = initialOpts.find((o) => (o.textContent || "").trim() === "-");',
    '      const topOpt = dashOpt || initialOpts[0];',
    '      fireClick(topOpt);',
    '      await sleep(260);',
    '      return { ok: true, msg: (topOpt.textContent || "").trim().slice(0, 34) + " (otomatis)" };',
    '    }',
    '    for (const kw of kwList) {',
    '      if (inputEl.readOnly) break;',
    '      await typeText(inputEl, kw, false);',
    '      let chosen = null;',
    '      for (let t = 0; t < 7; t++) {',
    '        await sleep(200);',
    '        const opts = getListboxOptions(inputEl);',
    '        chosen = findMatch(opts, kw);',
    '        if (chosen) break;',
    '      }',
    '      if (chosen) {',
    '        fireClick(chosen);',
    '        await sleep(240);',
    '        return { ok: true, msg: (chosen.textContent || "").trim().slice(0, 38) };',
    '      }',
    '    }',
    '    if (fallbackFirst) {',
    '      if (!inputEl.readOnly) { await typeText(inputEl, "", false); await sleep(300); }',
    '      const optsAll = getListboxOptions(inputEl);',
    '      if (optsAll.length > 0) {',
    '        const topOpt = optsAll.find((o) => (o.textContent || "").trim() === "-") || optsAll[0];',
    '        fireClick(topOpt);',
    '        await sleep(260);',
    '        return { ok: true, msg: (topOpt.textContent || "").trim().slice(0, 34) + " (teratas)" };',
    '      }',
    '    }',
    '    document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));',
    '    inputEl.blur();',
    '    await sleep(120);',
    '    return { ok: false, msg: "Pilih manual (" + primaryKw + ")" };',
    '  }',
    '',
    '  async function fillCurrentItem() {',
    '    const keg = KEGIATAN_LIST[curKegIdx];',
    '    const item = keg.items[curItemIdx];',
    '    const statusBox = document.getElementById("dnc-g-status");',
    '    const root = getDrawerRoot();',
    '    if (!root) {',
    '      statusBox.innerHTML = "<b style=\'color:#dc2626\'>Panel Tambah Rincian belum dibuka!</b><br>Klik tombol + Rincian di PANGRIPTA terlebih dahulu.";',
    '      return;',
    '    }',
    '    statusBox.innerHTML = "<b style=\'color:#1d4ed8\'>Mengisi Item #" + item.id + "...</b>";',
    '    const logs = [];',
    '    const elAkt = root.querySelector("input[data-path=\'aktifitas\']");',
    '    const resAkt = await selectMantineOption(elAkt, [keg.akt], false, true, 1600, false);',
    '    logs.push((resAkt.ok ? "✅" : "🟡") + " Aktifitas: " + resAkt.msg);',
    '    await sleep(400);',
    '    const elSub = await waitUntilEnabled(() => root.querySelector("input[data-path=\'detail_aktifitas\']"), 4500);',
    '    const resSub = await selectMantineOption(elSub, [keg.sub, keg.akt, "-"], false, true, 2400, true);',
    '    logs.push((resSub.ok ? "✅" : "🟡") + " Sub Aktifitas: " + resSub.msg);',
    '    await sleep(300);',
    '    const elRek = await waitUntilEnabled(() => root.querySelector("input[data-path=\'rekening\']"), 4500);',
    '    const nrekShort = item.nrek.includes("-") ? item.nrek.split("-").slice(1).join("-").trim() : item.nrek;',
    '    const resRek = await selectMantineOption(elRek, [item.rek, item.rek.replace(/\\./g, ""), nrekShort], false, false, 2000);',
    '    logs.push((resRek.ok ? "✅" : "🟡") + " Rekening: " + resRek.msg);',
    '    const elUr = root.querySelector("input[data-path=\'uraian\']");',
    '    if (elUr) {',
    '      await typeText(elUr, item.ur, true);',
    '      const okUr = normTxt(elUr.value) === normTxt(item.ur);',
    '      logs.push((okUr ? "✅" : "🟡") + " Uraian: " + (okUr ? "cocok" : "cek (" + (elUr.value || "kosong") + ")"));',
    '    }',
    '    const elSp = root.querySelector("textarea[data-path=\'spek\']");',
    '    if (elSp) {',
    '      await typeText(elSp, item.sp, true);',
    '      const okSp = normTxt(elSp.value) === normTxt(item.sp);',
    '      logs.push((okSp ? "✅" : "🟡") + " Spesifikasi: " + (okSp ? "cocok" : "cek"));',
    '    }',
    '    const vols = [[1, item.v1, item.s1], [2, item.v2, item.s2], [3, item.v3, item.s3], [4, item.v4 || 0, item.s4 || ""]];',
    '    for (const [num, vVal, sVal] of vols) {',
    '      const elVol = getNumberInputByLabel(root, new RegExp("^Volume\\\\s*" + num + "$", "i"));',
    '      if (vVal > 0) {',
    '        if (elVol) await typeText(elVol, String(vVal), true);',
    '        const elSat = root.querySelector("input[data-path=\'satuan" + num + "\']");',
    '        const kwSat = UNIT_ALIASES[String(sVal).toLowerCase()] || [sVal];',
    '        const resSat = await selectMantineOption(elSat, kwSat, true, false, 1200);',
    '        const vActual = elVol ? parseVolNum(elVol.value) : 0;',
    '        const okV = Math.abs(vActual - Number(vVal)) < 0.001;',
    '        logs.push((resSat.ok && okV ? "✅" : "🟡") + " Vol " + num + "=" + (elVol ? elVol.value : "?") + " | Sat " + num + ": " + resSat.msg);',
    '      } else if (elVol && elVol.value !== "0" && elVol.value !== "") {',
    '        await typeText(elVol, "0", true);',
    '      }',
    '    }',
    '    const elHarga = getNumberInputByLabel(root, /^Harga\\s*Satuan$/i);',
    '    if (elHarga) {',
    '      elHarga.scrollIntoView({ block: "center" });',
    '      await typeText(elHarga, String(item.hrg), true);',
    '      const okHrg = parseRpNum(elHarga.value) === Number(item.hrg);',
    '      logs.push((okHrg ? "✅" : "🟡") + " Harga Satuan: " + elHarga.value);',
    '    }',
    '    await sleep(300);',
    '    const elTot = getNumberInputByLabel(root, /^Total\\s*Jumlah$/i, true);',
    '    const formTot = elTot ? parseRpNum(elTot.value) : 0;',
    '    const badge = formTot === item.tot',
    '      ? "<div style=\'margin-top:6px;padding:6px 8px;background:#dcfce7;border:1px solid #86efac;border-radius:6px;color:#166534;font-weight:700\'>✅ TOTAL COCOK: " + fmtRp(formTot) + "<br><span style=\'font-weight:400;font-size:11px\'>Periksa sekilas semua field lalu klik Simpan manual.</span></div>"',
    '      : "<div style=\'margin-top:6px;padding:6px 8px;background:#fef3c7;border:1px solid #fcd34d;border-radius:6px;color:#92400e;font-weight:700\'>⚠️ Total Form: " + fmtRp(formTot) + " (Target: " + fmtRp(item.tot) + ")</div>";',
    '    statusBox.innerHTML = "<div style=\'font-size:11px;line-height:1.45;max-height:140px;overflow-y:auto\'>" + logs.join("<br>") + "</div>" + badge;',
    '  }',
    '',
    '  function escHtml(s) { return String(s === null || s === undefined ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/\x27/g, "&#39;"); }',
    '  function normTxt(s) { return String(s || "").toLowerCase().replace(/\\s+/g, " ").trim(); }',
    '  function normKey(s) { return String(s || "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim(); }',
    '  function normCompact(s) { return String(s || "").toLowerCase().replace(/[^a-z0-9]+/g, ""); }',
    '  function parseRpNum(str) { const d = String(str || "").replace(/[^\\d]/g, ""); return d ? parseInt(d, 10) : 0; }',
    '  function potTeks(s, maxLen = 120) { const t = String(s || "").trim(); return t.length > maxLen ? t.slice(0, maxLen) + "…" : t; }',
    '  function parseVolNum(str) {',
    '    const s = String(str || "").trim();',
    '    if (!s) return 0;',
    '    if (/^\\d{1,3}(?:\\.\\d{3})+$/.test(s)) return parseInt(s.replace(/\\./g, ""), 10);',
    '    const n = parseFloat(s.replace(/\\./g, (m, off, full) => (full.includes(",") ? "" : m)).replace(",", "."));',
    '    return isNaN(n) ? 0 : n;',
    '  }',
    '  function wordOverlap(src, tgt) {',
    '    const ws = src.split(" ").filter((w) => w.length >= 2);',
    '    if (!ws.length) return tgt.includes(src) ? 1 : 0;',
    '    const hit = ws.filter((w) => tgt.includes(w)).length;',
    '    return hit / ws.length;',
    '  }',
    '  function satuanCocok(expSat, domSats) {',
    '    const k = normTxt(expSat);',
    '    if (!k) return true;',
    '    const aliasList = (UNIT_ALIASES[k] || [k]).map((a) => normKey(a)).filter(Boolean);',
    '    if (!aliasList.includes(normKey(k))) aliasList.push(normKey(k));',
    '    return domSats.some((ds) => {',
    '      const dk = normKey(ds);',
    '      return aliasList.some((al) => dk === al || dk.includes(al) || al.includes(dk));',
    '    });',
    '  }',
    '',
    '  function ambilTeksRekapTanpaPanel() {',
    '    const prevDisp = panel.style.display;',
    '    const oldModal = document.getElementById("dnc-g-audit-modal");',
    '    if (oldModal) oldModal.style.display = "none";',
    '    panel.style.display = "none";',
    '    let rawTxt = "";',
    '    try {',
    '      const cands = Array.from(document.querySelectorAll("div, section, main")).filter((el) => {',
    '        if (el.id === PANEL_ID || el.closest("#" + PANEL_ID) || el.id === "dnc-g-audit-modal") return false;',
    '        const t = el.innerText || "";',
    '        const hasData = /Vol\\s*:/i.test(t) || /PRIORITAS[\\s-]*\\d/i.test(t);',
    '        return t.includes("Detail Pengelompokan Belanja Aktivitas") && hasData;',
    '      });',
    '      let best = null;',
    '      let bestLen = Infinity;',
    '      for (const el of cands) {',
    '        const len = (el.innerText || "").length;',
    '        if (len > 80 && len < bestLen) { bestLen = len; best = el; }',
    '      }',
    '      rawTxt = best ? (best.innerText || "") : (document.body.innerText || "");',
    '    } finally {',
    '      panel.style.display = prevDisp || "flex";',
    '      if (oldModal) oldModal.style.display = "flex";',
    '    }',
    '    return rawTxt;',
    '  }',
    '',
    '  function parseRekapDariTeks(rawTxt) {',
    '    const lines = String(rawTxt || "").split(/\\r?\\n/).map((l) => l.replace(/\\t+/g, "   ").trim()).filter(Boolean);',
    '    const activities = [];',
    '    const allItems = [];',
    '    let curAct = null;',
    '    let curSub = "";',
    '    let curRek = "";',
    '    let lastBoundaryIdx = -1;',
    '    const isRekCodeLine = (s) => /^\\d\\.\\d\\.\\d{2}\\./.test(s);',
    '    const isPrioAny = (s) => /PRIORITAS[\\s-]*\\d+/i.test(s);',
    '    const isPrioOnly = (s) => /^PRIORITAS[\\s-]*\\d+$/i.test(s);',
    '    const priceRe = /(?:@|Harga\\s*:)\\s*Rp\\s*([\\d.]+)/i;',
    '    const isBoundaryLine = (s) => {',
    '      if (!s) return true;',
    '      if (/^Rp\\s*[\\d.]+$/i.test(s)) return true;',
    '      if (/Vol\\s*:/i.test(s) || priceRe.test(s)) return true;',
    '      if (isPrioAny(s) || /[\\d.,]+\\s*%\\s*dari\\s*total/i.test(s)) return true;',
    '      if (isRekCodeLine(s)) return true;',
    '      if (/^(Uraian|Jumlah\\s*\\(Rp\\)|Aksi|Expand All|Collapse All|Detail Pengelompokan)/i.test(s)) return true;',
    '      if (/Rp\\s*[\\d.]+\\s*$/i.test(s)) return true;',
    '      return false;',
    '    };',
    '    for (let i = 0; i < lines.length; i++) {',
    '      const L = lines[i];',
    '      const next1 = lines[i + 1] || "";',
    '      const next2 = lines[i + 2] || "";',
    '      const isStandalonePrio = isPrioOnly(L);',
    '      const hasInlinePrio = !isStandalonePrio && isPrioAny(L);',
    '      if (hasInlinePrio || isStandalonePrio) {',
    '        let titleRaw = "";',
    '        if (hasInlinePrio) {',
    '          titleRaw = L.replace(/PRIORITAS[\\s-]*\\d+.*$/i, "").replace(/Rp\\s*[\\d.]+/gi, "").trim();',
    '        } else if (i > 0 && !isBoundaryLine(lines[i - 1]) && lines[i - 1] !== "-") {',
    '          titleRaw = lines[i - 1].replace(/Rp\\s*[\\d.]+/gi, "").trim();',
    '        }',
    '        if (titleRaw) {',
    '          let totalRp = null;',
    '          const mSelf = L.match(/Rp\\s*([\\d.]+)/i);',
    '          if (mSelf) totalRp = parseRpNum(mSelf[1]);',
    '          if (totalRp === null) {',
    '            for (let k = i + 1; k <= Math.min(i + 4, lines.length - 1); k++) {',
    '              if (isPrioAny(lines[k]) || /Vol\\s*:/i.test(lines[k]) || isRekCodeLine(lines[k])) break;',
    '              const mRp = lines[k].match(/^Rp\\s*([\\d.]+)$/i) || lines[k].match(/Rp\\s*([\\d.]+)/i);',
    '              if (mRp) { totalRp = parseRpNum(mRp[1]); lastBoundaryIdx = k; break; }',
    '            }',
    '          }',
    '          curAct = { titleRaw, titleNorm: normTxt(titleRaw), titleKey: normKey(titleRaw), totalRp, subs: [], reks: [], items: [] };',
    '          curSub = "";',
    '          curRek = "";',
    '          activities.push(curAct);',
    '          lastBoundaryIdx = Math.max(lastBoundaryIdx, i);',
    '          continue;',
    '        }',
    '      }',
    '      if (/[\\d.,]+\\s*%\\s*dari\\s*total/i.test(L)) {',
    '        lastBoundaryIdx = i;',
    '        continue;',
    '      }',
    '      // Baris "-" hanya dianggap Sub Aktifitas jika diikuti nominal Rp atau Kode Rekening (bukan spesifikasi "-" sebelum Vol:)',
    '      if (/^-\\s+Rp\\s*[\\d.]+$/i.test(L) || (L === "-" && !/Vol\\s*:/i.test(next1) && (/^Rp\\s*[\\d.]+$/i.test(next1) || isRekCodeLine(next1)))) {',
    '        curSub = "-";',
    '        if (curAct && !curAct.subs.includes("-")) curAct.subs.push("-");',
    '        lastBoundaryIdx = /^Rp\\s*[\\d.]+$/i.test(next1) ? i + 1 : i;',
    '        continue;',
    '      }',
    '      if (isRekCodeLine(L)) {',
    '        const mRek = L.match(/^(\\d(?:\\.\\d+){3,6})/);',
    '        curRek = mRek ? mRek[1] : L.split(/\\s+/)[0];',
    '        if (curAct && curRek && !curAct.reks.includes(curRek)) curAct.reks.push(curRek);',
    '        lastBoundaryIdx = i;',
    '        for (let k = i + 1; k <= Math.min(i + 4, lines.length - 1); k++) {',
    '          if (/^Rp\\s*[\\d.]+$/i.test(lines[k])) { lastBoundaryIdx = k; break; }',
    '          if (isRekCodeLine(lines[k]) || /Vol\\s*:/i.test(lines[k]) || isPrioAny(lines[k])) break;',
    '        }',
    '        continue;',
    '      }',
    '      if (curAct && !/Vol\\s*:/i.test(L) && !priceRe.test(L) && !/^Rp\\s*[\\d.]+$/i.test(L)) {',
    '        const isSubBeforeRek = (/Rp\\s*[\\d.]+$/i.test(L) && isRekCodeLine(next1)) || (/^Rp\\s*[\\d.]+$/i.test(next1) && isRekCodeLine(next2));',
    '        if (isSubBeforeRek && !/^Belanja\\s+/i.test(L)) {',
    '          const subClean = L.replace(/Rp\\s*[\\d.]+$/i, "").trim();',
    '          if (subClean) {',
    '            curSub = subClean;',
    '            if (!curAct.subs.includes(subClean)) curAct.subs.push(subClean);',
    '            lastBoundaryIdx = /^Rp\\s*[\\d.]+$/i.test(next1) ? i + 1 : i;',
    '            continue;',
    '          }',
    '        }',
    '      }',
    '      if (/Vol\\s*:/i.test(L)) {',
    '        let volBlock = L;',
    '        let endIdx = i;',
    '        if (!priceRe.test(volBlock)) {',
    '          for (let p = 1; p <= 2 && i + p < lines.length; p++) {',
    '            if (priceRe.test(lines[i + p])) {',
    '              volBlock = volBlock + " " + lines[i + p];',
    '              endIdx = i + p;',
    '              break;',
    '            }',
    '            if (/Vol\\s*:/i.test(lines[i + p]) || isPrioAny(lines[i + p]) || isRekCodeLine(lines[i + p])) break;',
    '          }',
    '        }',
    '        const mHarga = volBlock.match(priceRe);',
    '        if (!mHarga) continue;',
    '        const harga = parseRpNum(mHarga[1]);',
    '        const beforePrice = volBlock.slice(0, volBlock.indexOf(mHarga[0])).replace(/^.*Vol\\s*:\\s*/i, "").replace(/\\|\\s*$/g, "").trim();',
    '        let volTotal = 0;',
    '        let satRaw = "";',
    '        let satList = [];',
    '        if (/[xX×]/.test(beforePrice) && /\\d\\s*[^\\d\\s]*\\s*[xX×]\\s*\\d/.test(beforePrice)) {',
    '          const parts = beforePrice.split(/\\s*[xX×]\\s*/);',
    '          let prod = 1;',
    '          parts.forEach((pt) => {',
    '            const mp = pt.trim().match(/^(\\d+(?:[.,]\\d+)?)\\s*(.*)$/);',
    '            if (mp) { prod *= parseVolNum(mp[1]); if (mp[2].trim()) satList.push(mp[2].trim()); }',
    '          });',
    '          volTotal = prod;',
    '          satRaw = satList.join(" / ");',
    '        } else {',
    '          const mV = beforePrice.match(/^(\\d+(?:[.,]\\d+)*)\\s*(.*)$/);',
    '          if (mV) {',
    '            volTotal = parseVolNum(mV[1]);',
    '            satRaw = mV[2].trim();',
    '            satList = satRaw.split(/\\s*\\/\\s*/).map((s) => s.trim()).filter(Boolean);',
    '          }',
    '        }',
    '        let total = 0;',
    '        const afterHarga = volBlock.slice(volBlock.indexOf(mHarga[0]) + mHarga[0].length);',
    '        const mTotInline = afterHarga.match(/Rp\\s*([\\d.]+)/i);',
    '        if (mTotInline) {',
    '          total = parseRpNum(mTotInline[1]);',
    '        } else {',
    '          for (let k = endIdx + 1; k <= Math.min(endIdx + 2, lines.length - 1); k++) {',
    '            if (/^Rp\\s*([\\d.]+)$/i.test(lines[k])) {',
    '              total = parseRpNum(lines[k]);',
    '              endIdx = k;',
    '              break;',
    '            }',
    '            if (/Vol\\s*:/i.test(lines[k]) || isPrioAny(lines[k]) || isRekCodeLine(lines[k])) break;',
    '          }',
    '        }',
    '        const descLines = [];',
    '        for (let b = i - 1; b > lastBoundaryIdx && b >= i - 5; b--) {',
    '          const prev = lines[b];',
    '          if (isBoundaryLine(prev)) break;',
    '          descLines.unshift(prev);',
    '        }',
    '        const uraianDom = descLines[0] || "";',
    '        const spekDom = descLines.slice(1).join(" ").trim();',
    '        const beforeVol = descLines.filter((x) => x !== "-").join(" ");',
    '        const rec = {',
    '          rek: curRek, sub: curSub, uraian: uraianDom, spek: spekDom,',
    '          uraianKey: normKey(uraianDom), spekKey: normKey(spekDom),',
    '          uraianCompact: normCompact(uraianDom), spekCompact: normCompact(spekDom),',
    '          textLower: normTxt(beforeVol), keyText: normKey(beforeVol), compactText: normCompact(beforeVol),',
    '          label: (uraianDom || "Item").slice(0, 60),',
    '          volTotal, satRaw, satList, harga, total, used: false',
    '        };',
    '        allItems.push(rec);',
    '        if (curAct) curAct.items.push(rec);',
    '        lastBoundaryIdx = endIdx;',
    '        i = endIdx;',
    '      }',
    '    }',
    '    return { activities, allItems };',
    '  }',
    '',
    '  function auditSemuaFieldItem(it, dom) {',
    '    const kritis = [];',
    '    const detail = [];',
    '    if (dom.rek && it.rek && dom.rek !== it.rek) {',
    '      kritis.push({ field: "Kode Rekening salah", ada: dom.rek, seharusnya: it.rek, copyVal: it.rek });',
    '    }',
    '    const expVol = Number(it.v1 || 0) * (Number(it.v2 || 0) || 1) * (Number(it.v3 || 0) || 1) * (Number(it.v4 || 0) || 1);',
    '    if (Math.abs(Number(dom.volTotal || 0) - expVol) > 0.001) {',
    '      kritis.push({ field: "Jumlah Volume berbeda", ada: String(dom.volTotal || 0), seharusnya: String(expVol), copyVal: String(expVol) });',
    '    }',
    '    if (Number(dom.harga || 0) !== Number(it.hrg || 0)) {',
    '      kritis.push({ field: "Harga Satuan berbeda", ada: fmtRp(dom.harga), seharusnya: fmtRp(it.hrg), copyVal: String(it.hrg) });',
    '    }',
    '    if (Number(dom.total || 0) !== Number(it.tot || 0)) {',
    '      kritis.push({ field: "Total Rupiah berbeda", ada: fmtRp(dom.total), seharusnya: fmtRp(it.tot), copyVal: "" });',
    '    }',
    '    const expSats = [it.s1, it.v2 > 0 ? it.s2 : "", it.v3 > 0 ? it.s3 : "", it.v4 > 0 ? it.s4 : ""].filter(Boolean);',
    '    const missingSats = expSats.filter((s) => !satuanCocok(s, dom.satList || []));',
    '    if (missingSats.length) {',
    '      detail.push({ field: "Satuan belum lengkap", ada: dom.satRaw || "(kosong)", seharusnya: expSats.join(" / "), copyVal: "" });',
    '    }',
    '    const urExpK = normKey(it.ur);',
    '    const urExpC = normCompact(it.ur);',
    '    if (dom.uraianKey !== urExpK && dom.uraianCompact !== urExpC && !dom.keyText.startsWith(urExpK) && !dom.compactText.startsWith(urExpC)) {',
    '      detail.push({ field: "Nama / Uraian berbeda", ada: dom.uraian || "(tidak terbaca)", seharusnya: it.ur, copyVal: it.ur });',
    '    }',
    '    const spExpK = it.sp && it.sp !== "-" ? normKey(it.sp) : "";',
    '    const spExpC = it.sp && it.sp !== "-" ? normCompact(it.sp) : "";',
    '    if (spExpK) {',
    '      if (!dom.spekKey) {',
    '        detail.push({ field: "Spesifikasi masih kosong", ada: "(kosong)", seharusnya: it.sp, copyVal: it.sp });',
    '      } else if (dom.spekKey !== spExpK && dom.spekCompact !== spExpC && !dom.keyText.includes(spExpK) && !dom.compactText.includes(spExpC)) {',
    '        detail.push({ field: "Spesifikasi berbeda", ada: dom.spek, seharusnya: it.sp, copyVal: it.sp });',
    '      }',
    '    }',
    '    return { kritis, detail };',
    '  }',
    '',
    '  function renderKartuTemuanAudit(itemList, tipe) {',
    '    const isKritis = tipe === "kritis";',
    '    const brd = isKritis ? "#fca5a5" : "#fcd34d";',
    '    const hdrBg = isKritis ? "#fef2f2" : "#fffbeb";',
    '    const hdrCol = isKritis ? "#991b1b" : "#92400e";',
    '    return itemList.map((entry) => {',
    '      const rowsHtml = entry.diffs.map((df) => {',
    '        const btnCp = df.copyVal ? "<button class=\'dnc-aud-cp\' data-cp=\'" + escHtml(df.copyVal) + "\' style=\'margin-left:4px;padding:1px 6px;font-size:10px;border:1px solid #86efac;background:#fff;color:#166534;border-radius:4px;cursor:pointer;font-weight:700\'>Copy</button>" : "";',
    '        return "<div style=\'margin-top:4px;padding-top:4px;border-top:1px dashed #e2e8f0\'>" +',
    '          "<div style=\'font-weight:700;color:#334155;font-size:10.5px\'>• " + escHtml(df.field) + "</div>" +',
    '          "<div style=\'color:#b91c1c;word-break:break-word;font-size:10.5px\'><span style=\'opacity:0.85\'>Di PANGRIPTA:</span> " + escHtml(potTeks(df.ada)) + "</div>" +',
    '          "<div style=\'color:#15803d;word-break:break-word;font-size:10.5px\'><span style=\'opacity:0.85\'>Seharusnya (Excel):</span> <b>" + escHtml(potTeks(df.seharusnya)) + "</b>" + btnCp + "</div>" +',
    '          "</div>";',
    '      }).join("");',
    '      return "<div style=\'border:1px solid " + brd + ";border-radius:7px;background:#fff;margin-bottom:6px;overflow:hidden\'>" +',
    '        "<div style=\'background:" + hdrBg + ";color:" + hdrCol + ";padding:4px 7px;display:flex;justify-content:space-between;align-items:center;gap:6px;font-weight:700;font-size:11px\'>" +',
    '        "<span>Item #" + entry.it.id + " — " + escHtml(entry.it.ur) + "</span>" +',
    '        "<button class=\'dnc-aud-go\' data-idx=\'" + entry.itemIdx + "\' style=\'padding:2px 7px;font-size:10px;border:1px solid #cbd5e1;background:#fff;color:#1b365d;border-radius:4px;cursor:pointer;white-space:nowrap;font-weight:700\'>Buka</button>" +',
    '        "</div><div style=\'padding:4px 7px 6px\'>" + rowsHtml + "</div></div>";',
    '    }).join("");',
    '  }',
    '',
    '  function bindAksiLaporanAudit(container) {',
    '    if (!container) return;',
    '    container.querySelectorAll(".dnc-aud-cp").forEach((b) => { b.onclick = () => copyTxt(b.getAttribute("data-cp"), b); });',
    '    container.querySelectorAll(".dnc-aud-go").forEach((b) => {',
    '      b.onclick = () => {',
    '        const idx = parseInt(b.getAttribute("data-idx"), 10);',
    '        if (!isNaN(idx)) {',
    '          curItemIdx = idx;',
    '          render();',
    '          const m = document.getElementById("dnc-g-audit-modal");',
    '          if (m) m.remove();',
    '        }',
    '      };',
    '    });',
    '  }',
    '',
    '  function bukaModalLaporanAudit(judulBanner, ringkasanHtml, detailHtml, teksSalin) {',
    '    const old = document.getElementById("dnc-g-audit-modal");',
    '    if (old) old.remove();',
    '    const ov = document.createElement("div");',
    '    ov.id = "dnc-g-audit-modal";',
    '    Object.assign(ov.style, { position: "fixed", inset: "0", background: "rgba(15,23,42,0.55)", zIndex: "2147483647", display: "flex", alignItems: "center", justifyContent: "center", padding: "16px", fontFamily: "system-ui,sans-serif" });',
    '    ov.innerHTML = "<div style=\'width:100%;max-width:680px;max-height:86vh;background:#f8fafc;border-radius:12px;box-shadow:0 20px 45px rgba(0,0,0,0.3);display:flex;flex-direction:column;overflow:hidden;border:2px solid #1b365d\'>" +',
    '      "<div style=\'background:#1b365d;color:#fff;padding:12px 16px;display:flex;justify-content:space-between;align-items:center;gap:10px\'>" +',
    '      "<div><div style=\'font-weight:700;font-size:14px\'>Laporan Pengecekan Kesesuaian Input</div><div style=\'font-size:11px;opacity:0.88\'>" + escHtml(judulBanner) + "</div></div>" +',
    '      "<div style=\'display:flex;gap:6px\'><button id=\'dnc-am-cp\' style=\'padding:5px 10px;border:none;border-radius:6px;background:#16a34a;color:#fff;font-size:11px;font-weight:700;cursor:pointer\'>📋 Salin Laporan</button><button id=\'dnc-am-cls\' style=\'padding:5px 10px;border:none;border-radius:6px;background:#ef4444;color:#fff;font-size:12px;font-weight:700;cursor:pointer\'>✕ Tutup</button></div></div>" +',
    '      "<div id=\'dnc-am-body\' style=\'padding:14px 16px;overflow-y:auto;font-size:12px;color:#1e293b\'>" + ringkasanHtml + detailHtml + "</div></div>";',
    '    document.body.appendChild(ov);',
    '    ov.onclick = (e) => { if (e.target === ov) ov.remove(); };',
    '    document.getElementById("dnc-am-cls").onclick = () => ov.remove();',
    '    document.getElementById("dnc-am-cp").onclick = (e) => copyTxt(teksSalin, e.currentTarget);',
    '    bindAksiLaporanAudit(document.getElementById("dnc-am-body"));',
    '  }',
    '',
    '  function cekKeseluruhanRekap() {',
    '    const keg = KEGIATAN_LIST[curKegIdx];',
    '    const statusBox = document.getElementById("dnc-g-status");',
    '    const rawTxt = ambilTeksRekapTanpaPanel();',
    '    if (!rawTxt.includes("Detail Pengelompokan Belanja Aktivitas") && !rawTxt.includes("Rekapitulasi Aktivitas") && !/Vol\\s*:/i.test(rawTxt)) {',
    '      statusBox.innerHTML = "<div style=\'padding:7px;background:#fef3c7;border:1px solid #fcd34d;border-radius:6px;color:#92400e\'><b>Buka Menu Rekapitulasi Aktivitas dulu!</b><br>1. Klik tab <b>Rekapitulasi Aktivitas</b> di PANGRIPTA.<br>2. Buka semua dropdown (klik <b>Expand All</b>).<br>3. Klik lagi tombol <b>Cek Keseluruhan Input</b>.</div>";',
    '      return;',
    '    }',
    '    const parsed = parseRekapDariTeks(rawTxt);',
    '    const targetAktKey = normKey(keg.akt);',
    '    const targetSheetKey = normKey(keg.sheet);',
    '    let matchedAct = parsed.activities.find((a) => a.titleKey === targetAktKey) || parsed.activities.find((a) => a.titleKey === targetSheetKey) || null;',
    '    if (!matchedAct && parsed.activities.length) {',
    '      const cands = parsed.activities.filter((a) => a.titleKey.includes(targetAktKey) || targetAktKey.includes(a.titleKey) || (targetSheetKey.length >= 6 && (a.titleKey.includes(targetSheetKey) || targetSheetKey.includes(a.titleKey))))',
    '        .sort((a, b) => Math.abs(a.titleKey.length - targetAktKey.length) - Math.abs(b.titleKey.length - targetAktKey.length));',
    '      if (cands.length) matchedAct = cands[0];',
    '    }',
    '    if (matchedAct && !matchedAct.items.length) {',
    '      statusBox.innerHTML = "<div style=\'padding:7px;background:#fef3c7;border:1px solid #fcd34d;border-radius:6px;color:#92400e\'><b>Aktivitas \\"" + escHtml(matchedAct.titleRaw) + "\\" ditemukan (" + fmtRp(matchedAct.totalRp || 0) + "), tapi rinciannya belum terbuka!</b><br>Pastikan dropdown Aktivitas → Sub Aktivitas → Rekening untuk kegiatan ini sudah terbuka (klik <b>Expand All</b>), lalu klik Cek lagi.</div>";',
    '      return;',
    '    }',
    '    if (!matchedAct && parsed.activities.length > 0) {',
    '      const daftarTerbaca = parsed.activities.slice(0, 8).map((a) => "• " + escHtml(a.titleRaw)).join("<br>");',
    '      statusBox.innerHTML = "<div style=\'padding:7px;background:#fef3c7;border:1px solid #fcd34d;border-radius:6px;color:#92400e\'><b>Aktivitas \\"" + escHtml(keg.akt) + "\\" belum ditemukan di layar saat ini!</b><br><span style=\'font-size:10.5px\'>Aktivitas terbaca (" + parsed.activities.length + "):<br>" + daftarTerbaca + "<br><i>Tip: Pastikan kegiatan ini berada di halaman aktif PANGRIPTA lalu klik <b>Expand All</b>.</i></span></div>";',
    '      return;',
    '    }',
    '    const domItems = matchedAct ? matchedAct.items : parsed.allItems;',
    '    const aktTotalDom = matchedAct ? matchedAct.totalRp : null;',
    '    if (!domItems.length) {',
    '      statusBox.innerHTML = "<div style=\'padding:7px;background:#fef3c7;border:1px solid #fcd34d;border-radius:6px;color:#92400e\'><b>Rincian belum terbaca di layar!</b><br>Pastikan sudah di tab <b>Rekapitulasi Aktivitas</b> dan tombol <b>Expand All</b> sudah diklik hingga baris <i>Vol: ... @Rp ...</i> terlihat, lalu klik Cek lagi.</div>";',
    '      return;',
    '    }',
    '    const pasangan = [];',
    '    const sisa1 = [];',
    '    const sisa2 = [];',
    '    const hilangList = [];',
    '    // Pass 1: Rekening + Harga + Total + Uraian cocok',
    '    keg.items.forEach((it, idx) => {',
    '      const urK = normKey(it.ur);',
    '      const spK = it.sp && it.sp !== "-" ? normKey(it.sp) : "";',
    '      const cands = domItems.filter((d) => !d.used && (!d.rek || d.rek === it.rek) && d.harga === it.hrg && d.total === it.tot && (d.keyText.includes(urK) || wordOverlap(urK, d.keyText) >= 0.6));',
    '      if (cands.length) {',
    '        if (cands.length > 1 && spK) cands.sort((a, b) => wordOverlap(spK, b.keyText) - wordOverlap(spK, a.keyText));',
    '        cands[0].used = true;',
    '        pasangan.push({ it, itemIdx: idx, dom: cands[0] });',
    '      } else { sisa1.push({ it, itemIdx: idx }); }',
    '    });',
    '    // Pass 2: Harga + Total cocok atau Total + Uraian cocok',
    '    sisa1.forEach(({ it, itemIdx }) => {',
    '      const urK = normKey(it.ur);',
    '      let m = domItems.find((d) => !d.used && d.harga === it.hrg && d.total === it.tot && (d.keyText.includes(urK) || wordOverlap(urK, d.keyText) >= 0.5));',
    '      if (!m) m = domItems.find((d) => !d.used && d.total === it.tot && (d.keyText.includes(urK) || wordOverlap(urK, d.keyText) >= 0.5));',
    '      if (!m) m = domItems.find((d) => !d.used && (!d.rek || d.rek === it.rek) && d.harga === it.hrg && d.total === it.tot);',
    '      if (m) { m.used = true; pasangan.push({ it, itemIdx, dom: m }); } else { sisa2.push({ it, itemIdx }); }',
    '    });',
    '    // Pass 3: Nama cocok tapi beda nominal/volume/harga',
    '    sisa2.forEach(({ it, itemIdx }) => {',
    '      const urK = normKey(it.ur);',
    '      const spK = it.sp && it.sp !== "-" ? normKey(it.sp) : "";',
    '      const cands = domItems.filter((d) => !d.used && (d.keyText.includes(urK) || wordOverlap(urK, d.keyText) >= 0.6));',
    '      if (cands.length) {',
    '        cands.sort((a, b) => ((b.rek === it.rek ? 2 : 0) + (spK ? wordOverlap(spK, b.keyText) : 0)) - ((a.rek === it.rek ? 2 : 0) + (spK ? wordOverlap(spK, a.keyText) : 0)));',
    '        cands[0].used = true;',
    '        pasangan.push({ it, itemIdx, dom: cands[0] });',
    '      } else {',
    '        hilangList.push({ it, itemIdx });',
    '      }',
    '    });',
    '    pasangan.sort((a, b) => a.it.id - b.it.id);',
    '    const sempurnaList = [];',
    '    const bedaKritisItems = [];',
    '    const bedaDetailItems = [];',
    '    pasangan.forEach(({ it, itemIdx, dom }) => {',
    '      const res = auditSemuaFieldItem(it, dom);',
    '      if (res.kritis.length) {',
    '        bedaKritisItems.push({ it, itemIdx, diffs: res.kritis.concat(res.detail) });',
    '      } else if (res.detail.length) {',
    '        bedaDetailItems.push({ it, itemIdx, diffs: res.detail });',
    '      } else {',
    '        sempurnaList.push(it);',
    '      }',
    '    });',
    '    const ekstraList = domItems.filter((d) => !d.used);',
    '    const totExcel = keg.items.reduce((a, b) => a + b.tot, 0);',
    '    const totDomSum = domItems.reduce((a, b) => a + b.total, 0);',
    '    const totBanding = aktTotalDom !== null ? aktTotalDom : totDomSum;',
    '    const rekExcelUnik = [...new Set(keg.items.map((x) => x.rek).filter(Boolean))];',
    '    const rekDomUnik = matchedAct ? matchedAct.reks : [...new Set(domItems.map((x) => x.rek).filter(Boolean))];',
    '    const subDomTxt = matchedAct && matchedAct.subs.length ? matchedAct.subs.join(", ") : "-";',
    '    const nominalOk = bedaKritisItems.length === 0 && hilangList.length === 0 && ekstraList.length === 0 && totBanding === totExcel;',
    '    const semuaSempurna = nominalOk && bedaDetailItems.length === 0;',
    '    const bgBanner = semuaSempurna ? "#dcfce7;border:1px solid #86efac;color:#166534" : (nominalOk ? "#e0f2fe;border:1px solid #7dd3fc;color:#0369a1" : "#fef3c7;border:1px solid #fcd34d;color:#92400e");',
    '    const judulBanner = semuaSempurna ? "✅ SEMUA DATA SUDAH 100% COCOK!" : (nominalOk ? "✅ UANG & REKENING SUDAH PAS (" + bedaDetailItems.length + " Catatan Teks/Satuan)" : "⚠️ ADA YANG PERLU DIPERBAIKI!");',
    '    const pesanPanduan = semuaSempurna',
    '      ? "Semua nominal, rekening, volume, satuan, nama barang, dan spesifikasi sudah sama persis dengan Excel."',
    '      : (nominalOk ? "Total anggaran dan semua rekening sudah sesuai Excel. Cek catatan penulisan di bawah ini (klik Copy untuk menyalin teks Excel yang benar)." : "Terdapat perbedaan nilai/rekening atau item belum masuk. Periksa bagian bertanda merah di bawah ini.");',
    '    const ringkasanHtml = "<div style=\'padding:8px 9px;border-radius:7px;margin-bottom:7px;background:" + bgBanner + "\'>" +',
    '      "<div style=\'font-weight:700;font-size:11.5px\'>" + escHtml(judulBanner) + "</div>" +',
    '      "<div style=\'font-size:10.5px;margin-top:2px;line-height:1.4\'>" + escHtml(pesanPanduan) + "</div>" +',
    '      "<div style=\'font-size:10.5px;margin-top:5px;padding-top:5px;border-top:1px solid rgba(0,0,0,0.08)\'>" +',
    '      "Aktifitas: <b>" + escHtml(matchedAct ? matchedAct.titleRaw : keg.akt) + "</b><br>" +',
    '      "Sub Aktifitas: <b>" + escHtml(subDomTxt) + "</b> | Rekening: <b>" + rekDomUnik.length + "/" + rekExcelUnik.length + "</b> | Cocok Penuh: <b>" + sempurnaList.length + "/" + keg.items.length + "</b><br>" +',
    '      "Total Excel: <b>" + fmtRp(totExcel) + "</b> | Total PANGRIPTA: <b>" + fmtRp(totBanding) + "</b></div></div>";',
    '    let detailHtml = "";',
    '    if (bedaKritisItems.length) {',
    '      detailHtml += "<div style=\'font-weight:700;color:#991b1b;font-size:11px;margin:4px 0\'>❌ Wajib Diperbaiki — Beda Uang / Volume / Rekening (" + bedaKritisItems.length + " item):</div>" + renderKartuTemuanAudit(bedaKritisItems, "kritis");',
    '    }',
    '    if (hilangList.length) {',
    '      detailHtml += "<div style=\'font-weight:700;color:#991b1b;font-size:11px;margin:6px 0 4px\'>🚫 Belum Diinput atau Dropdown Masih Tertutup (" + hilangList.length + " item):</div>" +',
    '        hilangList.map((h) => "<div style=\'border:1px solid #fca5a5;background:#fef2f2;border-radius:6px;padding:5px 7px;margin-bottom:4px;display:flex;justify-content:space-between;align-items:center;gap:6px;font-size:10.5px\'><span><b>Item #" + h.it.id + "</b> — " + escHtml(h.it.ur) + "<br><span style=\'color:#64748b\'>Rek: " + escHtml(h.it.rek) + " | " + fmtRp(h.it.tot) + "</span></span><button class=\'dnc-aud-go\' data-idx=\'" + h.itemIdx + "\' style=\'padding:2px 7px;font-size:10px;border:1px solid #cbd5e1;background:#fff;color:#1b365d;border-radius:4px;cursor:pointer;font-weight:700\'>Buka</button></div>").join("");',
    '    }',
    '    if (ekstraList.length) {',
    '      detailHtml += "<div style=\'font-weight:700;color:#6b21a8;font-size:11px;margin:6px 0 4px\'>🟣 Item Tambahan / Dugaan Input Ganda di PANGRIPTA (" + ekstraList.length + " baris):</div>" +',
    '        ekstraList.map((d) => "<div style=\'border:1px solid #d8b4fe;background:#faf5ff;border-radius:6px;padding:5px 7px;margin-bottom:4px;font-size:10.5px\'><b>" + escHtml(d.label) + "</b> (" + fmtRp(d.total) + ")" + (d.rek ? "<br><span style=\'color:#64748b\'>Rek: " + escHtml(d.rek) + "</span>" : "") + "</div>").join("");',
    '    }',
    '    if (bedaDetailItems.length) {',
    '      detailHtml += "<div style=\'font-weight:700;color:#92400e;font-size:11px;margin:6px 0 4px\'>📝 Catatan Teks / Satuan — Uang Sudah Cocok (" + bedaDetailItems.length + " item):</div>" + renderKartuTemuanAudit(bedaDetailItems, "detail");',
    '    }',
    '    const adaTemuan = bedaKritisItems.length || hilangList.length || ekstraList.length || bedaDetailItems.length;',
    '    const barisTeks = ["LAPORAN CEK INPUT PANGRIPTA — " + (matchedAct ? matchedAct.titleRaw : keg.akt), "Total Excel: " + fmtRp(totExcel) + " | PANGRIPTA: " + fmtRp(totBanding), "Cocok Sempurna: " + sempurnaList.length + "/" + keg.items.length + " item"];',
    '    bedaKritisItems.forEach((e) => { barisTeks.push(""); barisTeks.push("[WAJIB PERBAIKI] Item #" + e.it.id + " - " + e.it.ur); e.diffs.forEach((d) => barisTeks.push("  - " + d.field + " | PANGRIPTA: " + d.ada + " | Excel: " + d.seharusnya)); });',
    '    hilangList.forEach((h) => barisTeks.push("[BELUM ADA] Item #" + h.it.id + " - " + h.it.ur + " (" + fmtRp(h.it.tot) + ")"));',
    '    ekstraList.forEach((d) => barisTeks.push("[EKSTRA/GANDA] " + d.label + " (" + fmtRp(d.total) + ")"));',
    '    bedaDetailItems.forEach((e) => { barisTeks.push(""); barisTeks.push("[CATATAN TEKS/SATUAN] Item #" + e.it.id + " - " + e.it.ur); e.diffs.forEach((d) => barisTeks.push("  - " + d.field + " | PANGRIPTA: " + d.ada + " | Excel: " + d.seharusnya)); });',
    '    const teksSalin = barisTeks.join("\\n");',
    '    const tombolToolbar = adaTemuan',
    '      ? "<div style=\'display:flex;gap:5px;margin-bottom:6px\'><button id=\'dnc-aud-zoom\' style=\'flex:1;padding:5px 8px;border:1px solid #93c5fd;background:#eff6ff;color:#1d4ed8;border-radius:6px;font-size:11px;font-weight:700;cursor:pointer\'>🔎 Perbesar Laporan</button><button id=\'dnc-aud-cpall\' style=\'padding:5px 8px;border:1px solid #cbd5e1;background:#fff;color:#334155;border-radius:6px;font-size:11px;font-weight:700;cursor:pointer\'>📋 Salin</button></div>"',
    '      : "";',
    '    statusBox.innerHTML = ringkasanHtml + tombolToolbar + "<div style=\'max-height:240px;overflow-y:auto\'>" + detailHtml + "</div>";',
    '    bindAksiLaporanAudit(statusBox);',
    '    const btnZoom = document.getElementById("dnc-aud-zoom");',
    '    if (btnZoom) btnZoom.onclick = () => bukaModalLaporanAudit(judulBanner, ringkasanHtml, detailHtml, teksSalin);',
    '    const btnCpAll = document.getElementById("dnc-aud-cpall");',
    '    if (btnCpAll) btnCpAll.onclick = () => copyTxt(teksSalin, btnCpAll);',
    '  }',
    '',
    '  async function copyTxt(txt, btn) {',
    '    try { await navigator.clipboard.writeText(String(txt)); if (btn) { const o = btn.textContent; btn.textContent = "✓"; setTimeout(() => (btn.textContent = o), 800); } }',
    '    catch (e) { prompt("Salin teks:", String(txt)); }',
    '  }',
    '',
    '  const panel = document.createElement("div");',
    '  panel.id = PANEL_ID;',
    '  Object.assign(panel.style, { position: "fixed", left: "16px", top: "70px", width: "360px", maxHeight: "calc(100vh - 88px)", background: "#fff", border: "2px solid #1b365d", borderRadius: "12px", boxShadow: "0 12px 30px rgba(0,0,0,0.22)", zIndex: "2147483647", fontFamily: "system-ui,sans-serif", fontSize: "12px", color: "#1e293b", display: "flex", flexDirection: "column", overflow: "hidden" });',
    '  panel.innerHTML = \'<div id="dnc-g-hdr" style="background:#1b365d;color:#fff;padding:10px 12px;display:flex;align-items:center;justify-content:space-between;cursor:move;user-select:none;"><div><div style="font-weight:700;font-size:13px;">⚡ Bantu Entri PANGRIPTA</div><div style="font-size:10px;opacity:0.85;">' + judulPaket.replace(/'/g, '') + '</div></div><div style="display:flex;gap:6px;"><button id="dnc-g-min" style="background:rgba(255,255,255,0.2);border:none;color:#fff;border-radius:5px;padding:2px 8px;cursor:pointer;font-weight:700;">—</button><button id="dnc-g-cls" style="background:#ef4444;border:none;color:#fff;border-radius:5px;padding:2px 8px;cursor:pointer;font-weight:700;">✕</button></div></div>\' +',
    '    \'<div id="dnc-g-body" style="padding:10px 12px;overflow-y:auto;display:flex;flex-direction:column;gap:8px;">\' +',
    (isMulti ? '    \'<div><div style="font-size:10px;font-weight:700;color:#64748b;margin-bottom:3px;">PILIH KEGIATAN / AKTIFITAS:</div><select id="dnc-g-keg" style="width:100%;padding:6px;border:1px solid #cbd5e1;border-radius:6px;font-size:11px;font-weight:700;color:#1b365d;background:#f8fafc;"></select></div>\' +' : ''),
    '    \'<div style="background:#f1f5f9;padding:8px;border-radius:8px;"><div style="display:flex;justify-content:space-between;font-weight:700;font-size:11px;margin-bottom:4px;"><span id="dnc-g-cnt"></span><span id="dnc-g-rp" style="color:#0f766e;"></span></div><div style="height:6px;background:#cbd5e1;border-radius:4px;overflow:hidden;"><div id="dnc-g-bar" style="height:100%;width:0%;background:#16a34a;"></div></div></div>\' +',
    '    \'<div style="display:flex;gap:5px;"><button id="dnc-g-prev" style="padding:5px 9px;border:1px solid #cbd5e1;background:#f8fafc;border-radius:6px;cursor:pointer;font-weight:700;">◀</button><select id="dnc-g-sel" style="flex:1;padding:5px;border:1px solid #cbd5e1;border-radius:6px;font-size:11px;background:#fff;"></select><button id="dnc-g-next" style="padding:5px 9px;border:1px solid #cbd5e1;background:#f8fafc;border-radius:6px;cursor:pointer;font-weight:700;">▶</button></div>\' +',
    '    \'<div id="dnc-g-card" style="border:1px solid #e2e8f0;border-radius:8px;padding:9px;background:#f8fafc;display:flex;flex-direction:column;gap:5px;"></div>\' +',
    '    \'<button id="dnc-g-fill" style="width:100%;padding:10px;background:#2563eb;color:#fff;border:none;border-radius:8px;font-weight:700;font-size:13px;cursor:pointer;">⚡ Isi Form Otomatis</button>\' +',
    '    \'<div style="display:flex;gap:6px;"><button id="dnc-g-done" style="flex:1;padding:8px;background:#16a34a;color:#fff;border:none;border-radius:8px;font-weight:700;font-size:12px;cursor:pointer;">✅ Tandai Selesai & Lanjut</button><button id="dnc-g-undo" style="padding:8px 10px;background:#e2e8f0;border:none;border-radius:8px;font-weight:700;cursor:pointer;">↺</button></div>\' +',
    '    \'<button id="dnc-g-cek-all" style="display:none;width:100%;padding:9px;background:#0f766e;color:#fff;border:none;border-radius:8px;font-weight:700;font-size:12px;cursor:pointer;">🔍 Cek Keseluruhan Input (Rekap Aktivitas)</button>\' +',
    '    \'<div id="dnc-g-status" style="padding:8px;border-radius:8px;background:#fff;border:1px dashed #cbd5e1;font-size:11px;color:#475569;">Buka + Rincian di PANGRIPTA lalu klik tombol biru di atas.</div>\' +',
    '    \'<div style="display:flex;justify-content:space-between;align-items:center;gap:6px;font-size:9.5px;line-height:1.25;color:#64748b;border-top:1px solid #e2e8f0;padding-top:5px;"><span>Penata Layanan Operasional Bidang Pengembangan Destinasi Pariwisata</span><button id="dnc-g-rst" style="background:none;border:none;color:#dc2626;cursor:pointer;text-decoration:underline;font-size:10px;white-space:nowrap;">Reset Progres</button></div></div>\';',
    '  document.body.appendChild(panel);',
    '',
    '  function render() {',
    '    const keg = KEGIATAN_LIST[curKegIdx];',
    '    const items = keg.items;',
    '    if (curItemIdx >= items.length) curItemIdx = 0;',
    '    const item = items[curItemIdx];',
    (isMulti ? '    const selKeg = document.getElementById("dnc-g-keg"); selKeg.innerHTML = KEGIATAN_LIST.map((k, ki) => { const d = k.items.filter(it => doneMap[keyDone(ki, it.id)]).length; return "<option value=\'" + ki + "\'" + (ki === curKegIdx ? " selected" : "") + ">" + k.sheet + " (" + d + "/" + k.items.length + ")</option>"; }).join("");' : ''),
    '    const doneCnt = items.filter((x) => doneMap[keyDone(curKegIdx, x.id)]).length;',
    '    const doneRp = items.filter((x) => doneMap[keyDone(curKegIdx, x.id)]).reduce((a, b) => a + b.tot, 0);',
    '    const totKegRp = items.reduce((a, b) => a + b.tot, 0);',
    '    document.getElementById("dnc-g-cnt").textContent = doneCnt + " / " + items.length + " Selesai";',
    '    document.getElementById("dnc-g-rp").textContent = fmtRp(doneRp) + " / " + fmtRp(totKegRp);',
    '    document.getElementById("dnc-g-bar").style.width = Math.round((doneCnt / (items.length || 1)) * 100) + "%";',
    '    document.getElementById("dnc-g-sel").innerHTML = items.map((x, i) => "<option value=\'" + i + "\'" + (i === curItemIdx ? " selected" : "") + ">" + (doneMap[keyDone(curKegIdx, x.id)] ? "✅ " : "") + "#" + x.id + " - " + x.ur + " (" + fmtRp(x.tot) + ")</option>").join("");',
    '    const koef = [];',
    '    if (item.v1) koef.push("<b>" + item.v1 + "</b> " + item.s1);',
    '    if (item.v2) koef.push("<b>" + item.v2 + "</b> " + item.s2);',
    '    if (item.v3) koef.push("<b>" + item.v3 + "</b> " + item.s3);',
    '    if (item.v4) koef.push("<b>" + item.v4 + "</b> " + item.s4);',
    '    const isDone = !!doneMap[keyDone(curKegIdx, item.id)];',
    '    const card = document.getElementById("dnc-g-card");',
    '    card.innerHTML = "<div style=\'display:flex;justify-content:space-between;align-items:center\'><b style=\'color:#1b365d\'>Item #" + item.id + " (Baris " + (item.baris || "-") + ")</b><span style=\'padding:2px 6px;border-radius:99px;font-size:10px;font-weight:700;background:" + (isDone ? "#dcfce7;color:#166534" : "#e0f2fe;color:#0369a1") + "\'>" + (isDone ? "SELESAI" : "BELUM") + "</span></div>" +',
    '      "<div style=\'display:flex;justify-content:space-between;gap:4px\'><span><b>Rek:</b> <code>" + item.rek + "</code></span><button class=\'dnc-cp\' data-cp=\'" + item.rek + "\' style=\'padding:1px 6px;font-size:10px;border:1px solid #cbd5e1;background:#fff;border-radius:4px;cursor:pointer\'>Copy</button></div>" +',
    '      "<div style=\'font-size:10px;color:#64748b\'>" + item.nrek + "</div>" +',
    '      "<div style=\'display:flex;justify-content:space-between;gap:4px\'><span><b>Uraian:</b> " + item.ur + "</span><button class=\'dnc-cp\' data-cp=\'" + item.ur.replace(/\'/g, "") + "\' style=\'padding:1px 6px;font-size:10px;border:1px solid #cbd5e1;background:#fff;border-radius:4px;cursor:pointer\'>Copy</button></div>" +',
    '      "<div style=\'display:flex;justify-content:space-between;gap:4px\'><span><b>Spek:</b> " + item.sp + "</span><button class=\'dnc-cp\' data-cp=\'" + item.sp.replace(/\'/g, "") + "\' style=\'padding:1px 6px;font-size:10px;border:1px solid #cbd5e1;background:#fff;border-radius:4px;cursor:pointer\'>Copy</button></div>" +',
    '      "<div><b>Vol & Sat:</b> " + koef.join(" × ") + "</div>" +',
    '      "<div style=\'display:flex;justify-content:space-between;border-top:1px solid #e2e8f0;padding-top:4px\'><span><b>Harga:</b> " + fmtRp(item.hrg) + "</span><b style=\'color:#0f766e\'>" + fmtRp(item.tot) + "</b></div>";',
    '    card.querySelectorAll(".dnc-cp").forEach((b) => { b.onclick = () => copyTxt(b.getAttribute("data-cp"), b); });',
    '    document.getElementById("dnc-g-fill").textContent = "⚡ Isi Form Otomatis (Item #" + item.id + ")";',
    '    const btnCekAll = document.getElementById("dnc-g-cek-all");',
    '    if (btnCekAll) btnCekAll.style.display = (items.length > 0 && doneCnt === items.length) ? "block" : "none";',
    '  }',
    '',
    (isMulti ? '  document.getElementById("dnc-g-keg").onchange = (e) => { curKegIdx = parseInt(e.target.value, 10); curItemIdx = 0; render(); };' : ''),
    '  document.getElementById("dnc-g-sel").onchange = (e) => { curItemIdx = parseInt(e.target.value, 10); render(); };',
    '  document.getElementById("dnc-g-prev").onclick = () => { const len = KEGIATAN_LIST[curKegIdx].items.length; curItemIdx = (curItemIdx - 1 + len) % len; render(); };',
    '  document.getElementById("dnc-g-next").onclick = () => { const len = KEGIATAN_LIST[curKegIdx].items.length; curItemIdx = (curItemIdx + 1) % len; render(); };',
    '  document.getElementById("dnc-g-fill").onclick = fillCurrentItem;',
    '  document.getElementById("dnc-g-cek-all").onclick = cekKeseluruhanRekap;',
    '  document.getElementById("dnc-g-done").onclick = () => {',
    '    const items = KEGIATAN_LIST[curKegIdx].items;',
    '    doneMap[keyDone(curKegIdx, items[curItemIdx].id)] = true;',
    '    saveDone();',
    '    const nxt = items.findIndex((x, i) => i > curItemIdx && !doneMap[keyDone(curKegIdx, x.id)]);',
    '    if (nxt >= 0) curItemIdx = nxt; else if (curItemIdx < items.length - 1) curItemIdx++;',
    '    render();',
    '  };',
    '  document.getElementById("dnc-g-undo").onclick = () => { delete doneMap[keyDone(curKegIdx, KEGIATAN_LIST[curKegIdx].items[curItemIdx].id)]; saveDone(); render(); };',
    '  document.getElementById("dnc-g-rst").onclick = () => { if (confirm("Reset semua progres?")) { doneMap = {}; saveDone(); curItemIdx = 0; render(); } };',
    '  document.getElementById("dnc-g-cls").onclick = () => panel.remove();',
    '  document.getElementById("dnc-g-min").onclick = () => { const b = document.getElementById("dnc-g-body"); b.style.display = b.style.display === "none" ? "flex" : "none"; };',
    '  const hdr = document.getElementById("dnc-g-hdr");',
    '  let drag = false, ox = 0, oy = 0;',
    '  hdr.onmousedown = (e) => { if (e.target.tagName === "BUTTON") return; drag = true; const r = panel.getBoundingClientRect(); ox = e.clientX - r.left; oy = e.clientY - r.top; };',
    '  window.addEventListener("mousemove", (e) => { if (!drag) return; panel.style.left = Math.max(0, e.clientX - ox) + "px"; panel.style.top = Math.max(0, e.clientY - oy) + "px"; });',
    '  window.addEventListener("mouseup", () => (drag = false));',
    '  render();',
    '})();'
  ].join('\n');
}

async function muatMenuM4(paksa = false) {
  if (!sudahDimuat['DNC-M4'] || paksa) {
    await muatDataDasar();
    stateMemori.riwayat_generate = await dbList(COLLECTIONS.riwayat_generate, { limit: 100 });
    sudahDimuat['DNC-M4'] = true;
  }
  isiOpsiFilterProyek('dnc-m4-proyek', '-- Pilih Proyek RKA --');
  if (stateMemori.proyek_rka.length && !document.getElementById('dnc-m4-proyek').value) {
    document.getElementById('dnc-m4-proyek').value = stateMemori.proyek_rka[0].id;
  }
  renderPilihanKegiatanM4();
  renderRiwayatGenerateM4();
}

function renderPilihanKegiatanM4() {
  const pid = document.getElementById('dnc-m4-proyek').value;
  const mode = document.getElementById('dnc-m4-mode').value;
  const wadah = document.getElementById('dnc-m4-kegiatan-wadah');
  const label = document.getElementById('dnc-m4-kegiatan-label');
  const kegs = stateMemori.kegiatan_rka.filter(k => k.proyek_id === pid);

  if (!pid || !kegs.length) {
    wadah.innerHTML = '<div class="dnc-teks-kecil">Belum ada kegiatan pada proyek terpilih.</div>';
    return;
  }

  if (mode === 'Satu Kegiatan') {
    label.textContent = 'Pilih 1 Kegiatan';
    wadah.innerHTML = kegs.map((k, idx) => `
      <label class="dnc-checklist-item">
        <span class="dnc-checklist-kiri">
          <input type="radio" name="dnc-m4-keg-pilih" value="${esc(k.id)}" ${idx === 0 ? 'checked' : ''}>
          <span><strong>${esc(k.nama_sheet)}</strong><span class="dnc-teks-kecil">${k.jumlah_item} item</span></span>
        </span>
        <span class="dnc-nominal">${formatRupiah(k.total_ekstrak)}</span>
      </label>`).join('');
  } else {
    label.textContent = mode === 'Seluruh Kegiatan' ? 'Seluruh Kegiatan Otomatis Disertakan' : 'Centang Kegiatan yang Disertakan';
    const dis = mode === 'Seluruh Kegiatan' ? 'disabled' : '';
    wadah.innerHTML = kegs.map(k => `
      <label class="dnc-checklist-item">
        <span class="dnc-checklist-kiri">
          <input type="checkbox" name="dnc-m4-keg-pilih" value="${esc(k.id)}" checked ${dis}>
          <span><strong>${esc(k.nama_sheet)}</strong><span class="dnc-teks-kecil">${k.jumlah_item} item</span></span>
        </span>
        <span class="dnc-nominal">${formatRupiah(k.total_ekstrak)}</span>
      </label>`).join('');
  }
  perbaruiNamaFileOtomatisM4();
}

function perbaruiNamaFileOtomatisM4() {
  const pid = document.getElementById('dnc-m4-proyek').value;
  const mode = document.getElementById('dnc-m4-mode').value;
  const prj = stateMemori.proyek_rka.find(p => p.id === pid);
  const slug = s => String(s || 'rka').toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '').slice(0, 32);
  let suffix = slug(prj?.kode_proyek || 'rka');
  if (mode === 'Satu Kegiatan') {
    const dipilih = document.querySelector('input[name="dnc-m4-keg-pilih"]:checked');
    const keg = stateMemori.kegiatan_rka.find(k => k.id === dipilih?.value);
    if (keg) suffix = slug(keg.nama_sheet);
  } else if (mode === 'Seluruh Kegiatan') {
    suffix = 'semua_' + slug(prj?.kode_proyek || 'rka');
  }
  document.getElementById('dnc-m4-nama-file').value = `panel_bantu_${suffix}.js`;
}

async function prosesGenerateSkrip(e, overrideConfig = null) {
  if (e) e.preventDefault();
  const pid = overrideConfig ? overrideConfig.proyek_id : document.getElementById('dnc-m4-proyek').value;
  const mode = overrideConfig ? overrideConfig.cakupan_mode : document.getElementById('dnc-m4-mode').value;
  const namaFileRaw = overrideConfig ? overrideConfig.nama_file_js : document.getElementById('dnc-m4-nama-file').value.trim();
  const simpanProgres = overrideConfig ? true : document.getElementById('dnc-m4-opsi-progres').checked;

  if (!pid) { tampilkanToast('Pilih Proyek RKA terlebih dahulu.', 'error'); return; }
  const kegProyek = stateMemori.kegiatan_rka.filter(k => k.proyek_id === pid);
  let kegTerpilih = [];

  if (overrideConfig) {
    const namaSet = new Set(overrideConfig.daftar_kegiatan.split(',').map(x => x.trim()));
    kegTerpilih = mode === 'Seluruh Kegiatan' ? kegProyek : kegProyek.filter(k => namaSet.has(k.nama_sheet));
    if (!kegTerpilih.length) kegTerpilih = kegProyek;
  } else if (mode === 'Seluruh Kegiatan') {
    kegTerpilih = kegProyek;
  } else {
    const ids = Array.from(document.querySelectorAll('input[name="dnc-m4-keg-pilih"]:checked')).map(el => el.value);
    kegTerpilih = kegProyek.filter(k => ids.includes(k.id));
  }

  if (!kegTerpilih.length) { tampilkanToast('Pilih minimal 1 kegiatan.', 'error'); return; }

  const btn = document.getElementById('dnc-m4-btn-generate');
  await denganLoading(btn, 'Menyusun Skrip...', async () => {
    const paketKeg = [];
    let totalItem = 0;
    let totalAnomali = 0;
    let totalAnggaran = 0;

    kegTerpilih.forEach(k => {
      const items = stateMemori.rincian_belanja
        .filter(r => r.kegiatan_id === k.id)
        .sort((a, b) => (a.urutan_item || 0) - (b.urutan_item || 0))
        .map((r, idx) => {
          totalItem++;
          totalAnggaran += Number(r.total_jumlah || 0);
          if (r.status_validasi === 'Anomali') totalAnomali++;
          return {
            id: idx + 1, baris: r.baris_excel || 0,
            rek: r.kode_rekening, nrek: r.nama_rekening,
            ur: r.uraian, sp: r.spesifikasi || '-',
            v1: Number(r.vol_1 || 0), s1: r.sat_1 || '',
            v2: Number(r.vol_2 || 0), s2: r.sat_2 || '',
            v3: Number(r.vol_3 || 0), s3: r.sat_3 || '',
            v4: Number(r.vol_4 || 0), s4: r.sat_4 || '',
            hrg: Number(r.harga_satuan || 0), tot: Number(r.total_jumlah || 0)
          };
        });
      if (items.length) {
        paketKeg.push({ sheet: k.nama_sheet, akt: k.nama_aktifitas, sub: k.nama_sub_aktifitas, items });
      }
    });

    if (!totalItem) throw new Error('Kegiatan terpilih belum memiliki item rincian belanja.');

    const namaFile = namaFileRaw.endsWith('.js') ? namaFileRaw : `${namaFileRaw}.js`;
    const prj = stateMemori.proyek_rka.find(p => p.id === pid);
    const judulPaket = paketKeg.length === 1
      ? `${paketKeg[0].sheet} (${totalItem} Item)`
      : `${prj?.kode_proyek || 'RKA'} (${paketKeg.length} Kegiatan • ${totalItem} Item)`;

    const kodeJs = bangunTemplatePanelBantuJs({
      judulPaket,
      storageKey: 'dnc_pangripta_' + namaFile.replace(/[^a-z0-9]/gi, '_').toLowerCase(),
      simpanProgres,
      daftarKegiatanData: paketKeg,
      unitAliases: buatPetaAliasSatuan()
    });

    kodeJsTerakhir = kodeJs;
    namaFileJsTerakhir = namaFile;

    document.getElementById('dnc-m4-verifikasi').className = 'dnc-kotak-status dnc-kotak-status-ok';
    document.getElementById('dnc-m4-verifikasi').innerHTML =
      `<strong>Skrip Siap Pakai: ${esc(namaFile)}</strong><br>` +
      `Cakupan: <strong>${paketKeg.length} Kegiatan</strong> &bull; Total Item: <strong>${totalItem}</strong> &bull; Total Anggaran Kontrol: <strong>${formatRupiah(totalAnggaran)}</strong>`;

    const warnEl = document.getElementById('dnc-m4-peringatan');
    if (totalAnomali > 0) {
      warnEl.classList.remove('dnc-disembunyikan');
      warnEl.innerHTML = `<strong>Perhatian:</strong> Masih ada <strong>${totalAnomali} item yang perlu dicek ulang (Anomali)</strong> karena tulisan koefisien dan volume di Excel berbeda. Sebaiknya periksa dulu di menu <strong>Dashboard</strong> atau <strong>Audit &amp; Rincian Belanja</strong> (klik <strong>Koreksi</strong> lalu ubah status ke <strong>OK</strong>) sebelum entri ke PANGRIPTA.`;
    } else {
      warnEl.classList.add('dnc-disembunyikan');
    }

    document.getElementById('dnc-m4-kode-preview').textContent = kodeJs.slice(0, 3500) + (kodeJs.length > 3500 ? '\n// ... (' + kodeJs.length + ' karakter total — gunakan tombol Unduh / Salin Kode)' : '');
    document.getElementById('dnc-m4-btn-unduh').disabled = false;
    document.getElementById('dnc-m4-btn-salin').disabled = false;

    if (!overrideConfig) {
      const riw = await dbCreate(COLLECTIONS.riwayat_generate, {
        proyek_id: pid,
        cakupan_mode: mode,
        daftar_kegiatan: paketKeg.map(k => k.sheet).join(', '),
        nama_file_js: namaFile,
        jumlah_item: totalItem,
        total_anggaran: totalAnggaran,
        versi_template: 'PANGRIPTA Mantine v7',
        dibuat_oleh: penggunaAktif.id
      });
      stateMemori.riwayat_generate.unshift(riw);
      renderRiwayatGenerateM4();
    }
    tampilkanToast(`Skrip ${namaFile} (${totalItem} item) siap diunduh atau disalin.`, 'sukses');
  });
}

function unduhFileJsM4() {
  if (!kodeJsTerakhir) return;
  const blob = new Blob([kodeJsTerakhir], { type: 'application/javascript;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = namaFileJsTerakhir;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
  tampilkanToast(`Mengunduh ${namaFileJsTerakhir}...`, 'sukses');
}

async function salinKodeJsM4() {
  if (!kodeJsTerakhir) return;
  try {
    await navigator.clipboard.writeText(kodeJsTerakhir);
    tampilkanToast('Seluruh kode skrip berhasil disalin! Siap ditempel di Chrome Snippets.', 'sukses');
  } catch (e) {
    tampilkanToast('Browser memblokir salin otomatis. Gunakan tombol Unduh File .js.', 'error');
  }
}

function renderRiwayatGenerateM4() {
  renderTabelDnc('dnc-m4-tbody-riwayat', stateMemori.riwayat_generate, [
    { label: 'Waktu', render: r => formatTanggal(r.dibuat) },
    { label: 'Nama File .js', render: r => `<span class="dnc-mono">${esc(r.nama_file_js)}</span><span class="dnc-teks-kecil">${esc(r.versi_template)}</span>` },
    { label: 'Cakupan', render: r => `<span class="dnc-badge dnc-badge-info">${esc(r.cakupan_mode)}</span>` },
    { label: 'Daftar Kegiatan', render: r => esc(r.daftar_kegiatan) },
    { label: 'Item', render: r => esc(r.jumlah_item) },
    { label: 'Total Anggaran', render: r => `<span class="dnc-nominal">${formatRupiah(r.total_anggaran)}</span>` },
    {
      label: 'Aksi', aksi: true,
      render: r => `<div class="dnc-tombol-aksi-grup">
        <button type="button" class="dnc-tombol dnc-tombol-utama dnc-tombol-kecil" data-m4-ulang="${esc(r.id)}">Generate Ulang</button>
        <button type="button" class="dnc-tombol dnc-tombol-bahaya dnc-tombol-kecil" data-m4-hapus="${esc(r.id)}">Hapus</button>
      </div>`
    }
  ]);

  document.querySelectorAll('[data-m4-ulang]').forEach(btn => {
    btn.onclick = async () => {
      const r = stateMemori.riwayat_generate.find(x => x.id === btn.getAttribute('data-m4-ulang'));
      if (r) {
        await prosesGenerateSkrip(null, r);
        await salinKodeJsM4();
      }
    };
  });

  document.querySelectorAll('[data-m4-hapus]').forEach(btn => {
    btn.onclick = async () => {
      const id = btn.getAttribute('data-m4-hapus');
      const ok = await bukaKonfirmasi('Hapus catatan riwayat generate ini?');
      if (!ok) return;
      await dbDelete(COLLECTIONS.riwayat_generate, id);
      stateMemori.riwayat_generate = stateMemori.riwayat_generate.filter(x => x.id !== id);
      renderRiwayatGenerateM4();
      tampilkanToast('Riwayat berhasil dihapus.', 'sukses');
    };
  });
}

// ===== BLOK: DNC_M5_PENGATURAN =====
async function muatMenuM5(paksa = false) {
  if (!penggunaAktif || penggunaAktif.role !== 'Admin') return;
  if (!sudahDimuat['DNC-M5'] || paksa) {
    const [kamus, users] = await Promise.all([
      dbList(COLLECTIONS.kamus_satuan),
      dbList(COLLECTIONS.pengguna)
    ]);
    stateMemori.kamus_satuan = kamus;
    stateMemori.pengguna = users;
    sudahDimuat['DNC-M5'] = true;
  }
  renderTabelSatuanM5();
  renderTabelPenggunaM5();
}

function renderTabelSatuanM5() {
  const q = teks(document.getElementById('dnc-m5-cari-satuan').value).trim();
  const list = stateMemori.kamus_satuan.filter(s =>
    !q || teks(s.kode_excel).includes(q) || teks(s.satuan_baku).includes(q) || teks(s.daftar_alias).includes(q)
  );
  renderTabelDnc('dnc-m5-tbody-satuan', list, [
    { label: 'Kode Excel', render: s => `<span class="dnc-mono">${esc(s.kode_excel)}</span>` },
    { label: 'Satuan Baku', render: s => `<strong>${esc(s.satuan_baku)}</strong>` },
    { label: 'Daftar Alias Pencarian PANGRIPTA', render: s => esc(s.daftar_alias) },
    {
      label: 'Aksi', aksi: true,
      render: s => `<div class="dnc-tombol-aksi-grup">
        <button type="button" class="dnc-tombol dnc-tombol-sekunder dnc-tombol-kecil" data-m5-edit-sat="${esc(s.id)}">Ubah</button>
        <button type="button" class="dnc-tombol dnc-tombol-bahaya dnc-tombol-kecil" data-m5-hapus-sat="${esc(s.id)}">Hapus</button>
      </div>`
    }
  ]);

  document.querySelectorAll('[data-m5-edit-sat]').forEach(btn => {
    btn.onclick = () => {
      const s = stateMemori.kamus_satuan.find(x => x.id === btn.getAttribute('data-m5-edit-sat'));
      if (s) bukaModalSatuanM5(s);
    };
  });

  document.querySelectorAll('[data-m5-hapus-sat]').forEach(btn => {
    btn.onclick = async () => {
      const id = btn.getAttribute('data-m5-hapus-sat');
      const ok = await bukaKonfirmasi('Hapus entri kamus satuan ini?');
      if (!ok) return;
      await dbDelete(COLLECTIONS.kamus_satuan, id);
      stateMemori.kamus_satuan = stateMemori.kamus_satuan.filter(x => x.id !== id);
      renderTabelSatuanM5();
      tampilkanToast('Kamus satuan dihapus.', 'sukses');
    };
  });
}

function bukaModalSatuanM5(edit = null) {
  bukaModalFormDnc({
    judul: edit ? 'Ubah Kamus Satuan' : 'Tambah Kamus Satuan',
    nilaiAwal: edit || {},
    fields: [
      { name: 'kode_excel', label: 'Kode / Singkatan di Excel', required: true, placeholder: 'hr / org / bh / per tayang' },
      { name: 'satuan_baku', label: 'Satuan Baku', required: true, placeholder: 'hari / orang / buah' },
      { name: 'daftar_alias', label: 'Daftar Alias Dropdown PANGRIPTA (pisah koma)', required: true, placeholder: 'hari, hr' }
    ],
    onSimpan: async d => {
      await cekUnik(COLLECTIONS.kamus_satuan, 'kode_excel', d.kode_excel, edit?.id || null);
      if (edit) {
        await dbUpdate(COLLECTIONS.kamus_satuan, edit.id, d);
        Object.assign(edit, d);
      } else {
        const baru = await dbCreate(COLLECTIONS.kamus_satuan, d);
        stateMemori.kamus_satuan.unshift(baru);
      }
      renderTabelSatuanM5();
      tampilkanToast('Kamus satuan berhasil disimpan.', 'sukses');
    }
  });
}

function renderTabelPenggunaM5() {
  const q = teks(document.getElementById('dnc-m5-cari-pengguna').value).trim();
  const list = stateMemori.pengguna.filter(u =>
    !q || teks(u.email).includes(q) || teks(u.nama_lengkap).includes(q) || teks(u.role).includes(q)
  );
  renderTabelDnc('dnc-m5-tbody-pengguna', list, [
    { label: 'Email', render: u => `<span class="dnc-mono">${esc(u.email)}</span>` },
    { label: 'Nama Lengkap', render: u => `<strong>${esc(u.nama_lengkap)}</strong>` },
    { label: 'Role', render: u => `<span class="dnc-badge ${u.role === 'Admin' ? 'dnc-badge-info' : 'dnc-badge-ok'}">${esc(u.role)}</span>` },
    { label: 'Dibuat', render: u => formatTanggal(u.dibuat) },
    {
      label: 'Aksi', aksi: true,
      render: u => `<div class="dnc-tombol-aksi-grup">
        <button type="button" class="dnc-tombol dnc-tombol-sekunder dnc-tombol-kecil" data-m5-edit-usr="${esc(u.id)}">Ubah</button>
        <button type="button" class="dnc-tombol dnc-tombol-bahaya dnc-tombol-kecil" data-m5-hapus-usr="${esc(u.id)}">Hapus</button>
      </div>`
    }
  ]);

  document.querySelectorAll('[data-m5-edit-usr]').forEach(btn => {
    btn.onclick = () => {
      const u = stateMemori.pengguna.find(x => x.id === btn.getAttribute('data-m5-edit-usr'));
      if (u) bukaModalPenggunaM5(u);
    };
  });

  document.querySelectorAll('[data-m5-hapus-usr]').forEach(btn => {
    btn.onclick = async () => {
      const u = stateMemori.pengguna.find(x => x.id === btn.getAttribute('data-m5-hapus-usr'));
      if (!u) return;
      if (u.id === penggunaAktif.id) { tampilkanToast('Tidak dapat menghapus akun yang sedang aktif.', 'error'); return; }
      const dipakaiPrj = stateMemori.proyek_rka.some(p => p.dibuat_oleh === u.id);
      if (dipakaiPrj) { tampilkanToast('Pengguna tidak dapat dihapus karena masih tercatat pada data proyek RKA.', 'error'); return; }
      const ok = await bukaKonfirmasi(`Hapus profil pengguna <strong>${esc(u.nama_lengkap)}</strong> (${esc(u.email)})?`);
      if (!ok) return;
      await dbDelete(COLLECTIONS.pengguna, u.id);
      stateMemori.pengguna = stateMemori.pengguna.filter(x => x.id !== u.id);
      renderTabelPenggunaM5();
      tampilkanToast('Profil pengguna berhasil dihapus.', 'sukses');
    };
  });
}

function bukaModalPenggunaM5(edit = null) {
  bukaModalFormDnc({
    judul: edit ? 'Ubah Profil Pengguna' : 'Tambah Profil Pengguna',
    nilaiAwal: edit ? { email: edit.email, nama_lengkap: edit.nama_lengkap, role: edit.role } : { role: 'Operator' },
    fields: [
      { name: 'email', label: 'Email', type: 'email', required: true },
      { name: 'nama_lengkap', label: 'Nama Lengkap', required: true },
      { name: 'role', label: 'Role', type: 'select', options: ['Operator', 'Admin'], required: true },
      {
        name: 'password_baru', label: edit ? 'Password Baru Operator (Kosongkan jika tetap)' : 'Password Operator (Wajib untuk role Operator)',
        type: 'password', required: false,
        hint: 'Untuk role Admin, kelola password melalui Firebase Authentication Console.'
      }
    ],
    onSimpan: async d => {
      const emailNorm = d.email.toLowerCase();
      await cekUnik(COLLECTIONS.pengguna, 'email', emailNorm, edit?.id || null);
      const payload = { email: emailNorm, nama_lengkap: d.nama_lengkap, role: d.role };
      if (d.role === 'Operator') {
        if (!edit && !d.password_baru) throw new Error('Password wajib diisi untuk akun Operator baru.');
        if (d.password_baru) payload.password_hash = await hashTeks(d.password_baru);
      }
      if (edit) {
        await dbUpdate(COLLECTIONS.pengguna, edit.id, payload);
        Object.assign(edit, payload);
      } else {
        const baru = await dbCreate(COLLECTIONS.pengguna, payload);
        stateMemori.pengguna.unshift(baru);
      }
      renderTabelPenggunaM5();
      tampilkanToast('Data pengguna berhasil disimpan.', 'sukses');
    }
  });
}

// ===== BLOK: DNC_BOOT =====
async function bukaMenu(kodeMenu) {
  if (kodeMenu === 'DNC-M5' && penggunaAktif?.role !== 'Admin') {
    tampilkanToast('Menu ini khusus untuk Admin.', 'error');
    return;
  }
  document.querySelectorAll('.dnc-seksi-menu').forEach(s => s.classList.add('dnc-disembunyikan'));
  const target = document.getElementById(`sec-${kodeMenu}`);
  if (target) target.classList.remove('dnc-disembunyikan');

  document.querySelectorAll('[data-menu]').forEach(btn => {
    btn.classList.toggle('aktif', btn.getAttribute('data-menu') === kodeMenu);
  });

  if (kodeMenu === 'DNC-M1') await muatMenuM1();
  else if (kodeMenu === 'DNC-M2') await muatMenuM2();
  else if (kodeMenu === 'DNC-M3') await muatMenuM3();
  else if (kodeMenu === 'DNC-M4') await muatMenuM4();
  else if (kodeMenu === 'DNC-M5') await muatMenuM5();
}

function bindEventsDnc() {
  // Login form (deteksi peran Admin / Operator otomatis)
  document.getElementById('dnc-form-login').onsubmit = prosesLogin;
  document.getElementById('dnc-btn-toggle-pass').onclick = e => togglePassword('dnc-login-password', e.currentTarget);

  // Navigasi & Logout
  document.querySelectorAll('[data-menu]').forEach(btn => {
    btn.onclick = () => bukaMenu(btn.getAttribute('data-menu'));
  });
  document.getElementById('dnc-btn-keluar').onclick = keluarAplikasi;
  document.getElementById('dnc-hp-btn-keluar').onclick = keluarAplikasi;

  // Modal Dinamis
  document.getElementById('dnc-form-dinamis').onsubmit = e => { if (_modalSubmitHandler) _modalSubmitHandler(e); else e.preventDefault(); };
  document.getElementById('dnc-modal-tutup').onclick = tutupModalFormDnc;
  document.getElementById('dnc-modal-batal').onclick = tutupModalFormDnc;

  // M1 Dashboard
  document.getElementById('dnc-m1-filter-proyek').onchange = renderDashboardM1;
  document.getElementById('dnc-m1-btn-refresh').onclick = () => muatMenuM1(true);

  // M2 Proyek & Impor Excel
  const dz = document.getElementById('dnc-dropzone-excel');
  const inpFile = document.getElementById('dnc-input-file-excel');
  dz.onclick = () => inpFile.click();
  dz.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); inpFile.click(); } };
  dz.ondragover = e => { e.preventDefault(); dz.classList.add('dragover'); };
  dz.ondragleave = () => dz.classList.remove('dragover');
  dz.ondrop = e => {
    e.preventDefault();
    dz.classList.remove('dragover');
    if (e.dataTransfer.files[0]) tanganiFileExcel(e.dataTransfer.files[0]);
  };
  inpFile.onchange = () => { if (inpFile.files[0]) tanganiFileExcel(inpFile.files[0]); };
  document.getElementById('dnc-form-simpan-impor').onsubmit = simpanProyekHasilImpor;
  document.getElementById('dnc-btn-batal-impor').onclick = () => {
    hasilParseSementara = null;
    inpFile.value = '';
    document.getElementById('dnc-panel-pratinjau-impor').classList.add('dnc-disembunyikan');
  };
  document.getElementById('dnc-m2-cari').oninput = debounce(renderDaftarProyekM2, 250);
  document.getElementById('dnc-m2-filter-tahun').onchange = renderDaftarProyekM2;
  document.getElementById('dnc-m2-filter-opd').onchange = renderDaftarProyekM2;
  document.getElementById('dnc-m2-btn-refresh').onclick = () => muatMenuM2(true);

  // M3 Audit & Rincian
  document.getElementById('dnc-m3-filter-proyek').onchange = () => { isiFilterKegiatanM3(); renderTabelRincianM3(); };
  document.getElementById('dnc-m3-filter-kegiatan').onchange = renderTabelRincianM3;
  document.getElementById('dnc-m3-filter-status').onchange = renderTabelRincianM3;
  document.getElementById('dnc-m3-cari').oninput = debounce(renderTabelRincianM3, 250);
  document.getElementById('dnc-m3-btn-tambah').onclick = () => bukaModalRincian(null);
  document.getElementById('dnc-m3-btn-edit-kegiatan').onclick = bukaModalEditKegiatanM3;
  document.getElementById('dnc-m3-btn-ekspor').onclick = eksporExcelKontrolM3;

  // M4 Generator
  document.getElementById('dnc-m4-proyek').onchange = renderPilihanKegiatanM4;
  document.getElementById('dnc-m4-mode').onchange = renderPilihanKegiatanM4;
  document.getElementById('dnc-m4-kegiatan-wadah').onchange = perbaruiNamaFileOtomatisM4;
  document.getElementById('dnc-form-generator').onsubmit = e => prosesGenerateSkrip(e);
  document.getElementById('dnc-m4-btn-unduh').onclick = unduhFileJsM4;
  document.getElementById('dnc-m4-btn-salin').onclick = salinKodeJsM4;
  document.getElementById('dnc-m4-btn-refresh').onclick = () => muatMenuM4(true);

  // M5 Kamus Satuan & Pengguna
  const setSubTabM5 = tab => {
    document.getElementById('dnc-m5-tab-satuan').classList.toggle('aktif', tab === 'satuan');
    document.getElementById('dnc-m5-tab-pengguna').classList.toggle('aktif', tab === 'pengguna');
    document.getElementById('dnc-m5-panel-satuan').classList.toggle('dnc-disembunyikan', tab !== 'satuan');
    document.getElementById('dnc-m5-panel-pengguna').classList.toggle('dnc-disembunyikan', tab !== 'pengguna');
  };
  document.getElementById('dnc-m5-tab-satuan').onclick = () => setSubTabM5('satuan');
  document.getElementById('dnc-m5-tab-pengguna').onclick = () => setSubTabM5('pengguna');
  document.getElementById('dnc-m5-cari-satuan').oninput = debounce(renderTabelSatuanM5, 250);
  document.getElementById('dnc-m5-btn-tambah-satuan').onclick = () => bukaModalSatuanM5(null);
  document.getElementById('dnc-m5-cari-pengguna').oninput = debounce(renderTabelPenggunaM5, 250);
  document.getElementById('dnc-m5-btn-tambah-pengguna').onclick = () => bukaModalPenggunaM5(null);
}

async function bootAplikasiDnc() {
  renderUiModePreview();
  bindEventsDnc();
  if (!IS_PREVIEW) {
    try {
      await initFirebaseProduksi();
      fbModAuth.onAuthStateChanged(fbAuth, async user => {
        if (!user) return;
        const snap = await fbModFs.getDoc(fbModFs.doc(fbDb, COLLECTIONS.pengguna, user.uid));
        const profil = snap.exists()
          ? { id: snap.id, ...snap.data() }
          : { id: user.uid, email: user.email, nama_lengkap: user.displayName || 'Administrator', role: 'Admin' };
        if (profil.role === 'Admin') terapkanSesiLogin(profil);
      });
    } catch (e) {
      tampilkanToast('Gagal menginisialisasi Firebase. Cek firebaseConfig di app.js.', 'error');
    }
  }
}

document.addEventListener('DOMContentLoaded', bootAplikasiDnc);
// ===== AKHIR BLOK: DNC_BOOT =====
