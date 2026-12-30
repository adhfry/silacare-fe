export interface HomeCareItem {
  id: number
  status: 'diajukan' | 'dikonfirmasi' | 'dalam_perjalanan' | 'sampel_diambil' | 'ditolak' | 'dibatalkan'
  tanggal: string
  jam: string
  kecamatan: string
  desa: string
  alamat: string
  layanan: { id: number; name: string; price: number }[]
  total_layanan: number
  jarak_km: number | null
  biaya_hs: number | null
  total: number | null
  petugas: { name: string } | null
  alasan: string | null
  surat_id: number | null
  hasil_siap: boolean
  can_cancel: boolean
  waktu: Record<string, string | null>
}

export interface HomeCareOptions {
  aktif: boolean
  biaya: { dasar: number; jarak_km: number; per_km: number }
  kecamatan: { code: string; name: string }[]
  desa_dikecualikan: string[]
  layanan: { id: number; name: string; price: string | number; category: string }[]
  jadwal: { tanggal: string; sisa: number; jam: string[] }[]
}

export const HOME_CARE_CONTACT = '6285259306093'

export const rupiah = (n: number | string) => `Rp ${Number(n || 0).toLocaleString('id-ID')}`

export const tanggalPanjang = (value: string, options: Intl.DateTimeFormatOptions = { weekday: 'long', day: 'numeric', month: 'long' }) =>
  new Date(`${value}T00:00:00`).toLocaleDateString('id-ID', options)
