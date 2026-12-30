// Membuat gambar berpanah, data panduan, dan PDF. Lihat README.md di folder ini.
const fs = require('fs')
const path = require('path')
const puppeteer = require('puppeteer-core')
const isi = require('./isi.cjs')

const APP = process.env.APP || 'http://localhost:3002'
const MOCK = 'http://mock.test/api'
const ROOT = path.resolve(__dirname, '../..')
const WEB = process.env.WEB || path.resolve(ROOT, '../labkesdasumenep/apps/web-public')
const CHROME = process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe'
const IMG = path.join(ROOT, 'public/panduan')
const wait = (ms) => new Promise((r) => setTimeout(r, ms))

// ---------- Data contoh (rekaan, bukan data pasien) ----------
const profile = (percent) => ({
  id: 1, status: 'active', phone: '6281200000000', phone_verified: true, needs_wa_verification: false,
  has_multiple_profiles: false, last_login_at: null, has_pending_update_request: false,
  completeness: { percent, missing_fields: [] },
  patient: {
    no_reg: 'CONTOH-001', name: 'PASIEN CONTOH', nik: '3529000000000000', nik_masked: '3529********0000',
    gender: 'P', tempat_lahir: 'SUMENEP', tgl_lahir: '1990-01-01', golongan_darah: 'O', agama: 'ISLAM',
    status_perkawinan: 'KAWIN', pekerjaan: 'WIRASWASTA', phone: '081200000000', email: null, fktp: null,
    alamat: 'Jalan Contoh Nomor 1', rt_rw: '001/002', kel_desa: 'Pajagalan', kecamatan: 'Kota Sumenep',
    is_bpjs: false, no_bpjs: null, is_perokok: false, jenis_perokok: null,
  },
})
const cfdKategori = { tersedia: true, tanggal_terakhir: null, tanggal_boleh_lagi: null, alasan: null }
const queue = {
  id: 7, tanggal: '2027-01-05', jam_kedatangan: '09:00', antrian_ke: 4, status: 'pending', dibatalkan: false,
  dibatalkan_at: null, ditolak: false, ditolak_at: null, ditolak_alasan: null, is_kunjungan_cfd: false,
  can_cancel: true, revisi_count: 0, revisi_sisa: 3, can_revise: true, cfd_hasil_ready: false, cfd_hasil: null,
  qr_available: true, qr_expired: false, qr_text: 'CONTOH-QR', sudah_diverifikasi: false, can_follow_up: false,
  follow_up_next_at: null, pembayaran: { total_biaya: 50000, status: 'WAITING_PAYMENT' },
}
// Pola acak tetap dengan tiga kotak sudut, hanya menyerupai QR (tidak bisa dipindai).
const finder = (x, y) => `<path d="M${x} ${y}h7v7h-7z"/><path fill="#fff" d="M${x + 1} ${y + 1}h5v5h-5z"/><path d="M${x + 2} ${y + 2}h3v3h-3z"/>`
const inCorner = (x, y) => (x < 8 && (y < 8 || y > 12)) || (x > 12 && y < 8)
const qr = 'data:image/svg+xml;utf8,' + encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="-1 -1 23 23"><rect x="-1" y="-1" width="23" height="23" fill="#fff"/>'
  + Array.from({ length: 441 }, (_, i) => [i % 21, Math.floor(i / 21), (Math.imul(i + 7, 2654435761) >>> 13) % 2])
    .filter(([x, y, on]) => on && !inCorner(x, y)).map(([x, y]) => `<rect x="${x}" y="${y}" width="1" height="1"/>`).join('')
  + finder(0, 0) + finder(14, 0) + finder(0, 14) + '</svg>')
const homeCare = (status) => ({
  id: 3, status, tanggal: '2027-01-05', jam: '09:00', kecamatan: 'Kota Sumenep', desa: 'Pajagalan',
  alamat: 'Jalan Contoh Nomor 1', layanan: [{ id: 1, name: 'Darah Lengkap', price: 50000 }], total_layanan: 50000,
  jarak_km: status === 'diajukan' ? null : 4, biaya_hs: status === 'diajukan' ? null : 20000,
  total: status === 'diajukan' ? null : 70000, petugas: status === 'diajukan' ? null : { name: 'Petugas Labkesda' },
  alasan: null, surat_id: null, hasil_siap: false, can_cancel: true, waktu: {},
})
const detail = {
  id: 5, tanggal: '2026-12-21', jam: '08:30', jenis_spesimen: 'Darah', antrian_ke: 12, is_kunjungan_cfd: false,
  status: 'completed', status_konfirmasi: 'approved', is_ready: true, pdf_link: '#', kesimpulan: null,
  qr_expired: true, qr_image: null, sudah_diverifikasi: true, dibatalkan: false, ditolak: false,
  ditolak_alasan: null, can_follow_up: false, follow_up_next_at: null,
  layanan: [{ nama: 'Glukosa Acak', harga: 20000 }],
  biaya: { total_biaya: 20000, diskon: null, total_tagihan: 20000 },
  items: [{ nama: 'Glukosa Acak', parameter: 'Glukosa', hasil: '98', satuan: 'mg/dL', nilai_rujukan: '< 140', flag: null }],
}

function reply(url, method, state, layanan) {
  const p = url.slice(MOCK.length).split('?')[0]
  if (p === '/patient-portal/me') return profile(state.percent ?? 100)
  if (p === '/patient-portal/auth/check-identity') return { status: state.identity || 'need_activation' }
  if (p === '/patient-portal/auth/request-otp') return { otp_sent: true, cooldown_until: null }
  if (p === '/patient-portal/auth/verify-otp') return { activation_token: 'contoh' }
  if (p === '/patient-portal/cfd-status') return { jadwal: { hari: 'Minggu', jam: '07.00', lokasi: 'Taman Bunga' }, kelayakan: { is_layak: true, kuota: { sisa: 30, penuh: false }, kategori: { asam_urat: cfdKategori, cholesterol: cfdKategori }, sudah_cfd_hari_ini: false }, riwayat_terakhir: null }
  if (p === '/cfd/timing') return { allowed: true, next_available_at: null }
  if (p === '/patient-portal/queues/quota') return { used: 0, limit: 2, remaining: 2 }
  if (p === '/patient-portal/queues') return state.queues ? [{ ...queue, qr_image: qr, layanan: layanan.filter((l) => l.name === 'Darah Lengkap') }] : []
  if (p === '/patient-portal/layanan') return layanan
  if (p === '/patient-portal/history') return { items: [{ id: 5, tanggal: '2026-12-21', jenis: 'pemeriksaan_umum', antrian_ke: 12, status: 'completed', status_konfirmasi: 'approved', is_ready: true, qr_available: false, qr_expired: true }], meta: { current_page: 1, last_page: 1, total: 1 } }
  if (p.startsWith('/patient-portal/history/')) return detail
  if (p === '/patient-portal/home-care/options') return {
    aktif: true, biaya: { dasar: 20000, jarak_km: 5, per_km: 5000 },
    kecamatan: [{ code: '35.29.01', name: 'Kota Sumenep' }], desa_dikecualikan: [], layanan,
    jadwal: ['05', '06', '07', '08', '09', '11'].map((d) => ({ tanggal: `2027-01-${d}`, sisa: 6, jam: ['08:00', '09:00', '10:00', '11:00', '13:00', '15:00', '17:00', '19:00'] })),
  }
  if (p === '/patient-portal/home-care') return state.homeCare ? [homeCare(state.homeCare)] : []
  if (p === '/patient-portal/wilayah/villages') return [{ code: '35.29.01.1001', name: 'Pajagalan' }]
  return []
}

// ---------- Penanda merah ----------
async function mark(page, targets) {
  for (const target of targets) {
    const found = await page.evaluate(({ target }) => {
      const visible = (e) => e.getClientRects().length > 0
      const all = [...document.querySelectorAll(target.sel || 'button, a, label')].filter(visible)
      const el = target.text ? all.find((e) => e.innerText.replace(/\s+/g, ' ').trim().startsWith(target.text)) : all[0]
      if (!el) return false
      el.setAttribute('data-mark', '')
      return true
    }, { target })
    if (!found) throw new Error('Penanda tidak ditemukan: ' + JSON.stringify(target))
  }
  await page.evaluate(() => {
    const first = document.querySelector('[data-mark]')
    const r = first.getBoundingClientRect()
    if (r.bottom > innerHeight - 90 || r.top < 90) first.scrollIntoView({ block: 'center', behavior: 'instant' })
  })
  await wait(250)
  await page.evaluate(() => {
    const NS = 'http://www.w3.org/2000/svg'
    const svg = document.createElementNS(NS, 'svg')
    svg.setAttribute('style', 'position:fixed;inset:0;width:100vw;height:100vh;z-index:99999;pointer-events:none;filter:drop-shadow(0 1px 2px rgba(0,0,0,.35))')
    const add = (tag, attrs) => {
      const e = document.createElementNS(NS, tag)
      for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v)
      svg.appendChild(e)
    }
    for (const el of document.querySelectorAll('[data-mark]')) {
      const r = el.getBoundingClientRect()
      const x = Math.max(4, r.left - 4), y = r.top - 4
      const w = Math.min(innerWidth - 8 - x + 4, r.width + 8), h = r.height + 8
      add('rect', { x, y, width: w, height: h, rx: 14, fill: 'none', stroke: '#e11d48', 'stroke-width': 4 })
      const cx = x + w / 2
      const above = y > 150
      const ey = above ? y - 5 : y + h + 5
      const sy = above ? ey - 70 : ey + 70
      const sx = cx + (cx > innerWidth / 2 ? -70 : 70)
      const a = Math.atan2(ey - sy, cx - sx)
      const tip = (len, off) => `${cx - len * Math.cos(a + off)},${ey - len * Math.sin(a + off)}`
      add('line', { x1: sx, y1: sy, x2: cx - 14 * Math.cos(a), y2: ey - 14 * Math.sin(a), stroke: '#e11d48', 'stroke-width': 9, 'stroke-linecap': 'round' })
      add('polygon', { points: `${cx},${ey} ${tip(27, 0.48)} ${tip(27, -0.48)}`, fill: '#e11d48' })
    }
    document.body.appendChild(svg)
  })
}

// ---------- Cara mencapai tiap layar ----------
const click = async (page, text) => {
  await page.waitForFunction((t) => [...document.querySelectorAll('button, a')].some((e) => e.innerText.trim().startsWith(t) && !e.disabled), { timeout: 30000 }, text)
  await page.evaluate((t) => [...document.querySelectorAll('button, a')].find((e) => e.innerText.trim().startsWith(t) && !e.disabled).click(), text)
  await wait(600)
}
const type = async (page, placeholder, value) => {
  await page.waitForSelector(`[placeholder="${placeholder}"]`)
  await page.type(`[placeholder="${placeholder}"]`, value)
}
const identity = async (page) => {
  await type(page, '16 digit sesuai KTP', '3529000000000000')
  await type(page, '08xxxxxxxxxx', '081200000000')
}
const toOtp = async (page) => { await identity(page); await click(page, 'Lanjutkan'); await page.waitForSelector('[placeholder="6 digit dari WhatsApp"]') }
const toPhoto = async (page) => { await identity(page); await click(page, 'Lanjutkan'); await page.waitForFunction(() => document.body.innerText.includes('Tidak Memiliki KTP')) }
const openForm = async (page) => {
  await click(page, 'Buat Janji Baru')
  await page.waitForFunction(() => document.body.innerText.includes('Darah Lengkap'))
}
const fillQueue = async (page) => {
  await openForm(page)
  await page.evaluate(() => {
    const set = (el, v) => { el.value = v; el.dispatchEvent(new Event('input', { bubbles: true })) }
    set(document.querySelector('input[type=date]'), '2027-01-05')
    set(document.querySelector('input[type=time]'), '09:00')
  })
  await page.evaluate(() => [...document.querySelectorAll('button, label')].find((e) => e.innerText.trim().startsWith('Darah Lengkap')).click())
  await wait(500)
}
const hcStep = async (page, n) => {
  await page.waitForSelector('input[type=checkbox]')
  await page.evaluate(() => [...document.querySelectorAll('label')].find((e) => e.innerText.trim().startsWith('Darah Lengkap')).click())
  if (n === 1) return
  await click(page, 'Lanjut')
  await page.select('select', '35.29.01')
  await page.waitForFunction(() => document.querySelectorAll('select')[1].options.length > 1)
  await (await page.$$('select'))[1].select('35.29.01.1001')
  await page.type('textarea', 'Jalan Contoh Nomor 1, depan masjid')
  if (n === 2) return
  await click(page, 'Lanjut')
  await page.evaluate(() => document.querySelector('button[aria-pressed]').click())
  await wait(300)
  await click(page, '09:00')
  if (n === 3) return
  await click(page, 'Lanjut')
  await page.click('input[type=checkbox]')
}

const SHOTS = {
  'akun-1': { url: '/', mark: [{ text: 'Daftar Akun' }] },
  'akun-2': { url: '/daftar', do: identity, mark: [{ text: 'Lanjutkan' }] },
  'akun-3': { url: '/daftar', do: toOtp, mark: [{ text: 'Verifikasi' }] },
  'akun-4': { url: '/daftar', do: async (p) => { await toOtp(p); await type(p, '6 digit dari WhatsApp', '123456'); await click(p, 'Verifikasi'); await p.waitForSelector('[placeholder="Minimal 8 karakter"]') }, mark: [{ text: 'Aktifkan Akun' }] },
  'akun-5': { url: '/daftar', state: { identity: 'not_found' }, do: toPhoto, mark: [{ text: 'Kamera' }, { text: 'Tidak Memiliki KTP' }] },
  'akun-6': { url: '/daftar', state: { identity: 'not_found' }, do: async (p) => { await toPhoto(p); await click(p, 'Tidak Memiliki KTP') }, mark: [{ text: 'Daftar Sekarang' }] },
  'akun-7': { url: '/login', mark: [{ sel: 'button[type=submit]' }] },
  'antrean-1': { url: '/dashboard', login: true, mark: [{ text: 'Antrean Online' }] },
  'antrean-2': { url: '/dashboard/antrean', login: true, mark: [{ text: 'Buat Janji Baru' }] },
  'antrean-3': { url: '/dashboard/antrean', login: true, do: fillQueue, mark: [{ sel: 'input[type=date]' }] },
  'antrean-4': { url: '/dashboard/antrean', login: true, do: fillQueue, mark: [{ text: 'Konfirmasi Janji' }] },
  'antrean-5': { url: '/dashboard/antrean', login: true, state: { queues: true }, mark: [{ sel: 'img[src^="data:image/svg"]' }] },
  'hc-1': { url: '/dashboard', login: true, mark: [{ text: 'Home Care' }] },
  'hc-2': { url: '/dashboard/home-care', login: true, mark: [{ text: 'Ajukan pemeriksaan' }] },
  'hc-3': { url: '/dashboard/home-care/ajukan', login: true, do: (p) => hcStep(p, 1), mark: [{ text: 'Lanjut' }] },
  'hc-4': { url: '/dashboard/home-care/ajukan', login: true, do: (p) => hcStep(p, 2), mark: [{ text: 'Lanjut' }] },
  'hc-5': { url: '/dashboard/home-care/ajukan', login: true, do: (p) => hcStep(p, 3), mark: [{ sel: 'button[aria-pressed=true]' }, { text: 'Lanjut' }] },
  'hc-6': { url: '/dashboard/home-care/ajukan', login: true, do: (p) => hcStep(p, 4), mark: [{ text: 'Kirim permohonan' }] },
  'hc-7': { url: '/dashboard/home-care', login: true, state: { homeCare: 'diajukan' }, mark: [{ sel: 'li[aria-current=step]' }] },
  'hc-8': { url: '/dashboard/home-care', login: true, state: { homeCare: 'dikonfirmasi' }, mark: [{ sel: 'li[aria-current=step]' }] },
  'hasil-1': { url: '/dashboard', login: true, mark: [{ sel: 'nav a[href="/dashboard/riwayat"]' }] },
  'hasil-2': { url: '/dashboard/riwayat', login: true, mark: [{ sel: 'a[href="/dashboard/riwayat/5"]' }] },
  'hasil-3': { url: '/dashboard/riwayat/5', login: true, mark: [{ text: 'Lihat / Unduh PDF' }] },
  'cfd-1': { url: '/', mark: [{ text: 'Daftar Pemeriksaan Gratis' }] },
  'cfd-2': { url: '/cfd', mark: [{ sel: 'input' }] },
  'data-1': { url: '/dashboard/akun', login: true, state: { percent: 60 }, mark: [{ text: 'Update Informasi Pasien' }] },
  'data-2': { url: '/dashboard/akun/update-data', login: true, state: { percent: 60 }, mark: [{ sel: 'button[type=submit]' }] },
}

async function capture(browser, id, layanan) {
  const shot = SHOTS[id]
  const state = shot.state || {}
  const context = await browser.createBrowserContext()
  const page = await context.newPage()
  await page.setViewport({ width: 390, height: 760, deviceScaleFactor: 1.5, isMobile: true, hasTouch: true })
  await page.emulateTimezone('Asia/Jakarta')
  await page.setRequestInterception(true)
  page.on('request', (req) => {
    if (!req.url().startsWith(MOCK)) return req.continue()
    const headers = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' }
    if (req.method() === 'OPTIONS') return req.respond({ status: 204, headers })
    req.respond({ status: 200, headers, contentType: 'application/json', body: JSON.stringify({ status: 'success', message: 'OK', data: reply(req.url(), req.method(), state, layanan) }) })
  })
  await page.evaluateOnNewDocument((login) => {
    sessionStorage.setItem('silacare_completeness_prompted', '1')
    if (login) localStorage.setItem('silacare_token', 'contoh')
  }, !!shot.login)
  await page.goto(APP + shot.url, { waitUntil: 'networkidle2', timeout: 60000 })
  await wait(900)
  if (shot.do) await shot.do(page)
  await wait(900)
  await mark(page, shot.mark)
  await page.screenshot({ path: path.join(IMG, id + '.jpg'), type: 'jpeg', quality: 80 })
  await context.close()
}

// ---------- PDF ----------
function pdfHtml() {
  const img = (id) => `data:image/jpeg;base64,${fs.readFileSync(path.join(IMG, id + '.jpg')).toString('base64')}`
  const logo = `data:image/png;base64,${fs.readFileSync(path.join(ROOT, 'public/logo/silacare-logo.png')).toString('base64')}`
  return `<!doctype html><meta charset="utf-8"><style>
  * { box-sizing: border-box; margin: 0 }
  body { font-family: 'Segoe UI', Arial, sans-serif; color: #172033; font-size: 10pt; line-height: 1.4 }
  header { display: flex; align-items: center; gap: 14px; border-bottom: 3px solid #0c79d4; padding-bottom: 10px }
  header img { height: 56px } h1 { font-size: 19pt }
  .toc { margin-top: 14px; padding-left: 18px }
  h2 { font-size: 14pt; color: #0a5fa8; margin-bottom: 3px }
  section { break-inside: avoid; margin-top: 16px }
  .grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px; margin-top: 10px }
  figure { break-inside: avoid; border: 1px solid #d8dee9; border-radius: 8px; padding: 5px }
  figure img { width: 100%; border: 1px solid #e5e9f0; border-radius: 6px }
  b.n { display: inline-block; width: 17px; height: 17px; border-radius: 50%; background: #0c79d4; color: #fff; text-align: center; font-size: 8.5pt; line-height: 17px; margin-right: 5px }
  figcaption { margin-bottom: 4px; min-height: 92px; font-size: 9pt; line-height: 1.3 } figcaption p { font-size: 8.5pt; color: #475569 }
  ul { margin: 8px 0 0 16px }
  </style>
  <header><img src="${logo}" alt=""><div><h1>Panduan SiLACARE</h1><p>Portal pasien UPTD Laboratorium Kesehatan Daerah Kabupaten Sumenep</p></div></header>
  <p style="margin-top:12px">Ikuti <b>panah merah</b> pada setiap gambar. Nama dan data pada gambar hanyalah contoh.</p>
  <ol class="toc">${isi.map((s) => `<li>${s.title[0]}</li>`).join('')}</ol>
  ${isi.map((s, i) => `<section><h2>${i + 1}. ${s.title[0]}</h2><p>${s.intro[0]}</p>
    <div class="grid">${s.steps.map(([id, title, text], n) => `<figure><figcaption><b class="n">${n + 1}</b><b>${title}</b><p>${text}</p></figcaption><img src="${img(id)}" alt=""></figure>`).join('')}</div>
    ${s.notes ? `<ul>${s.notes.map((x) => `<li>${x[0]}</li>`).join('')}</ul>` : ''}</section>`).join('')}`
}

;(async () => {
  const res = await fetch('https://api.silakes.labkesdasumenep.id/api/patient-portal/layanan')
  const all = (await res.json()).data
  // Beberapa tarif asli, satu per jenis, supaya daftar contoh tidak kembar.
  const layanan = ['Darah Lengkap', 'Golongan Darah', 'Hb', 'Glukosa', 'Kolesterol', 'Asam Urat']
    .map((w) => { const found = all.find((l) => l.name === w) || all.find((l) => l.name.startsWith(w)); return found && { ...found, name: w === 'Darah Lengkap' ? w : found.name } })
    .filter(Boolean)

  fs.mkdirSync(IMG, { recursive: true })
  const browser = await puppeteer.launch({ executablePath: CHROME, headless: true })
  const only = process.argv.slice(2)
  const failed = []
  for (const id of isi.flatMap((s) => s.steps.map((x) => x[0]))) {
    if (only.length && !only.includes(id)) continue
    try { await capture(browser, id, layanan); console.log('ok', id) } catch (e) { failed.push(id); console.log('GAGAL', id, e.message.slice(0, 160)) }
  }
  if (failed.length) { await browser.close(); process.exit(1) }

  const data = isi.map((s) => ({
    key: s.key,
    title: { id: s.title[0], en: s.title[1] },
    intro: { id: s.intro[0], en: s.intro[1] },
    notes: (s.notes || []).map((n) => ({ id: n[0], en: n[1] })),
    steps: s.steps.map(([img, ti, xi, te, xe]) => ({ img, title: { id: ti, en: te }, text: { id: xi, en: xe } })),
  }))
  const json = JSON.stringify(data, null, 2) + '\n'
  fs.writeFileSync(path.join(ROOT, 'app/utils/panduanData.json'), json)

  const page = await browser.newPage()
  await page.setContent(pdfHtml(), { waitUntil: 'load' })
  await page.pdf({
    path: path.join(IMG, 'panduan-silacare.pdf'), format: 'A4', printBackground: true,
    margin: { top: '12mm', bottom: '14mm', left: '12mm', right: '12mm' },
    displayHeaderFooter: true, headerTemplate: '<span></span>',
    footerTemplate: '<div style="width:100%;font-size:7pt;text-align:center;color:#64748b">Panduan SiLACARE · UPTD Labkesda Sumenep · halaman <span class="pageNumber"></span> dari <span class="totalPages"></span></div>',
  })
  await browser.close()

  // Salinan untuk website publik (PDF tetap satu, di SiLaCare).
  if (fs.existsSync(WEB)) {
    fs.mkdirSync(path.join(WEB, 'public/panduan'), { recursive: true })
    fs.mkdirSync(path.join(WEB, 'app/data'), { recursive: true })
    for (const s of data) for (const step of s.steps) fs.copyFileSync(path.join(IMG, step.img + '.jpg'), path.join(WEB, 'public/panduan', step.img + '.jpg'))
    fs.writeFileSync(path.join(WEB, 'app/data/panduan.json'), json)
  }
  console.log('selesai')
})()
