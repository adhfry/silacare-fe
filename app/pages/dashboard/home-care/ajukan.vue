<script setup lang="ts">
import { Search, MapPin, CheckCircle2 } from 'lucide-vue-next'
import { rupiah, tanggalPanjang, type HomeCareOptions } from '~/utils/homeCare'

definePageMeta({ layout: 'dashboard', middleware: 'auth' })

const api = useApi()
const auth = useAuthStore()
const { getCurrentPosition } = useGeolocation()

const options = ref<HomeCareOptions | null>(null)
const loading = ref(true)
const step = ref(1)
const labels = ['Pemeriksaan', 'Alamat', 'Jadwal', 'Kirim']
const errorMessage = ref('')
const submitting = ref(false)
const locating = ref(false)
const search = ref('')
const villages = ref<{ code: string; name: string }[]>([])

const form = reactive({
  layanan_ids: [] as number[],
  kecamatan_code: '',
  desa_code: '',
  alamat: '',
  latitude: null as number | null,
  longitude: null as number | null,
  kontak: '',
  tanggal: '',
  jam: '',
  catatan: '',
  setuju: false,
})

const grouped = computed(() => {
  const q = search.value.trim().toLowerCase()
  const map = new Map<string, HomeCareOptions['layanan']>()
  for (const l of options.value?.layanan ?? []) {
    if (q && !l.name.toLowerCase().includes(q)) continue
    map.set(l.category, [...(map.get(l.category) ?? []), l])
  }
  return map
})
const chosen = computed(() => (options.value?.layanan ?? []).filter((l) => form.layanan_ids.includes(l.id)))
const subtotal = computed(() => chosen.value.reduce((sum, l) => sum + Number(l.price), 0))
const slots = computed(() => options.value?.jadwal.find((d) => d.tanggal === form.tanggal)?.jam ?? [])
const kecamatanName = computed(() => options.value?.kecamatan.find((k) => k.code === form.kecamatan_code)?.name)
const desaName = computed(() => villages.value.find((v) => v.code === form.desa_code)?.name)

watch(() => form.kecamatan_code, async (code) => {
  form.desa_code = ''
  villages.value = []
  if (!code) return
  try {
    const all = await api.get<{ code: string; name: string }[]>(`/patient-portal/wilayah/villages?district_code=${code}`)
    if (form.kecamatan_code !== code) return
    villages.value = all.filter((v) => !options.value?.desa_dikecualikan.includes(v.code))
  } catch {
    errorMessage.value = 'Daftar desa gagal dimuat. Pilih ulang kecamatan.'
  }
})
watch(() => form.tanggal, () => { form.jam = '' })

async function useLocation() {
  locating.value = true
  errorMessage.value = ''
  try {
    const pos = await getCurrentPosition()
    form.latitude = pos.latitude
    form.longitude = pos.longitude
  } catch {
    errorMessage.value = 'Lokasi tidak bisa diambil. Anda tetap bisa lanjut dengan alamat tertulis.'
  } finally {
    locating.value = false
  }
}

function problem(): string {
  if (step.value === 1 && !form.layanan_ids.length) return 'Pilih minimal satu pemeriksaan.'
  if (step.value === 2) {
    if (!form.desa_code) return 'Pilih kecamatan dan desa.'
    if (form.alamat.trim().length < 10) return 'Tulis alamat lengkap beserta patokannya.'
    if (!/^(\+?62|0)8\d{7,12}$/.test(form.kontak.replace(/[\s-]/g, ''))) return 'Isi nomor WhatsApp yang aktif.'
  }
  if (step.value === 3 && (!form.tanggal || !form.jam)) return 'Pilih tanggal dan jam kunjungan.'
  if (step.value === 4 && !form.setuju) return 'Centang persetujuan terlebih dahulu.'
  return ''
}

function goTo(n: number) {
  step.value = n
  errorMessage.value = ''
  window.scrollTo({ top: 0 })
}

async function next() {
  errorMessage.value = problem()
  if (errorMessage.value) return
  if (step.value < 4) return goTo(step.value + 1)

  submitting.value = true
  try {
    const { kecamatan_code, ...payload } = form
    await api.post('/patient-portal/home-care', { ...payload, kontak: form.kontak.replace(/[\s-]/g, '') })
    await navigateTo('/dashboard/home-care?terkirim=1', { replace: true })
  } catch (err) {
    errorMessage.value = err instanceof ApiError ? err.message : 'Gagal mengirim permohonan'
    // Kuota bisa habis selagi formulir diisi.
    options.value = await api.get<HomeCareOptions>('/patient-portal/home-care/options').catch(() => options.value)
  } finally {
    submitting.value = false
  }
}

onMounted(async () => {
  form.kontak = (auth.profile?.phone || auth.profile?.patient.phone || '').replace(/^62/, '0')
  try {
    options.value = await api.get<HomeCareOptions>('/patient-portal/home-care/options')
    if (!options.value.aktif) return navigateTo('/dashboard/home-care', { replace: true })
  } catch (err) {
    errorMessage.value = err instanceof ApiError ? err.message : 'Gagal memuat formulir'
  } finally {
    loading.value = false
  }
})

const field = 'w-full rounded-xl border-2 border-neutral-200 bg-white px-4 py-3 text-[15px] text-neutral-900 outline-none focus:border-primary-500 disabled:bg-neutral-100'
</script>

<template>
  <div>
    <PageHeader title="Ajukan Home Care" />
    <div class="px-5 pb-8">
      <ol class="mb-4 grid grid-cols-4 gap-1.5" :aria-label="`Langkah ${step} dari 4`">
        <li v-for="(label, i) in labels" :key="label">
          <span class="block h-1.5 rounded-full" :class="i < step ? 'bg-primary-600' : 'bg-neutral-200'" />
          <span class="mt-1 block text-center text-[11px]" :class="i + 1 === step ? 'font-bold text-neutral-900' : 'text-neutral-400'">{{ label }}</span>
        </li>
      </ol>

      <div v-if="loading" class="space-y-3">
        <SkeletonBlock class="h-12 w-full" />
        <SkeletonBlock class="h-64 w-full" />
      </div>

      <form v-else-if="options" class="space-y-4" novalidate @submit.prevent="next">
        <section v-if="step === 1" class="rounded-2xl bg-white p-4 shadow-sm shadow-neutral-200/60">
          <h2 class="font-heading text-base font-semibold text-neutral-900">Pemeriksaan apa yang diperlukan?</h2>
          <div class="relative mt-3">
            <Search class="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-neutral-400" />
            <input v-model="search" type="search" :class="field" class="pl-9!" placeholder="Cari nama pemeriksaan" aria-label="Cari nama pemeriksaan">
          </div>
          <div class="mt-3 max-h-[50vh] space-y-3 overflow-y-auto pr-1">
            <p v-if="!grouped.size" class="py-6 text-center text-sm text-neutral-400">Pemeriksaan tidak ditemukan.</p>
            <fieldset v-for="[category, list] in grouped" :key="category">
              <legend class="mb-1.5 text-xs font-semibold text-neutral-500">{{ category }}</legend>
              <label v-for="l in list" :key="l.id" class="mb-1.5 flex cursor-pointer items-center gap-3 rounded-xl border-2 px-3 py-2.5 text-sm"
                :class="form.layanan_ids.includes(l.id) ? 'border-primary-500 bg-primary-50' : 'border-neutral-100'">
                <input v-model="form.layanan_ids" type="checkbox" :value="l.id" class="size-4 accent-primary-600">
                <span class="flex-1 text-neutral-800">{{ l.name }}</span>
                <span class="shrink-0 font-semibold text-neutral-700">{{ rupiah(l.price) }}</span>
              </label>
            </fieldset>
          </div>
        </section>

        <section v-else-if="step === 2" class="space-y-3 rounded-2xl bg-white p-4 shadow-sm shadow-neutral-200/60">
          <h2 class="font-heading text-base font-semibold text-neutral-900">Ke mana petugas harus datang?</h2>
          <label class="block text-sm font-medium text-neutral-700">Kecamatan
            <select v-model="form.kecamatan_code" :class="field" class="mt-1.5">
              <option value="" disabled>Pilih kecamatan</option>
              <option v-for="k in options.kecamatan" :key="k.code" :value="k.code">{{ k.name }}</option>
            </select>
          </label>
          <label class="block text-sm font-medium text-neutral-700">Desa atau kelurahan
            <select v-model="form.desa_code" :disabled="!villages.length" :class="field" class="mt-1.5">
              <option value="" disabled>{{ form.kecamatan_code ? 'Pilih desa' : 'Pilih kecamatan dulu' }}</option>
              <option v-for="v in villages" :key="v.code" :value="v.code">{{ v.name }}</option>
            </select>
          </label>
          <p class="text-xs text-neutral-400">Wilayah kepulauan belum bisa dilayani.</p>
          <label class="block text-sm font-medium text-neutral-700">Alamat lengkap dan patokan
            <textarea v-model="form.alamat" rows="3" maxlength="300" :class="field" class="mt-1.5" placeholder="Nama jalan atau dusun, nomor rumah, patokan terdekat" />
          </label>
          <button type="button" class="inline-flex items-center gap-2 text-sm font-semibold text-primary-600" :disabled="locating" @click="useLocation">
            <CheckCircle2 v-if="form.latitude" class="size-4 text-secondary-600" />
            <MapPin v-else class="size-4" />
            {{ locating ? 'Mengambil lokasi…' : form.latitude ? 'Titik lokasi tersimpan' : 'Sertakan titik lokasi saya (boleh dilewati)' }}
          </button>
          <AppInput v-model="form.kontak" label="Nomor WhatsApp yang bisa dihubungi" type="tel" inputmode="tel" required />
        </section>

        <section v-else-if="step === 3" class="rounded-2xl bg-white p-4 shadow-sm shadow-neutral-200/60">
          <h2 class="font-heading text-base font-semibold text-neutral-900">Kapan sebaiknya petugas datang?</h2>
          <p class="mb-1.5 mt-3 text-sm font-medium text-neutral-700">Tanggal</p>
          <div class="grid grid-cols-3 gap-2">
            <button v-for="d in options.jadwal" :key="d.tanggal" type="button" :disabled="!d.sisa" :aria-pressed="form.tanggal === d.tanggal"
              class="rounded-xl border-2 px-2 py-2 text-center text-sm disabled:opacity-40"
              :class="form.tanggal === d.tanggal ? 'border-primary-500 bg-primary-50 text-primary-700' : 'border-neutral-200 text-neutral-700'"
              @click="form.tanggal = d.tanggal">
              <span class="block font-semibold">{{ tanggalPanjang(d.tanggal, { day: 'numeric', month: 'short' }) }}</span>
              <span class="block text-xs">{{ tanggalPanjang(d.tanggal, { weekday: 'long' }) }}</span>
              <span class="block text-[11px] text-neutral-400">{{ d.sisa ? `sisa ${d.sisa}` : 'penuh' }}</span>
            </button>
          </div>
          <template v-if="form.tanggal">
            <p class="mb-1.5 mt-4 text-sm font-medium text-neutral-700">Jam (WIB)</p>
            <div class="grid grid-cols-4 gap-2">
              <button v-for="j in slots" :key="j" type="button" :aria-pressed="form.jam === j" class="rounded-xl border-2 py-2 text-sm font-semibold"
                :class="form.jam === j ? 'border-primary-500 bg-primary-50 text-primary-700' : 'border-neutral-200 text-neutral-700'" @click="form.jam = j">{{ j }}</button>
            </div>
          </template>
          <label class="mt-4 block text-sm font-medium text-neutral-700">Catatan untuk petugas (boleh kosong)
            <textarea v-model="form.catatan" rows="2" maxlength="300" :class="field" class="mt-1.5" placeholder="Mis. pasien lansia, sedang puasa" />
          </label>
        </section>

        <section v-else class="space-y-3 rounded-2xl bg-white p-4 text-sm shadow-sm shadow-neutral-200/60">
          <h2 class="font-heading text-base font-semibold text-neutral-900">Periksa sebelum mengirim</h2>
          <div>
            <p class="text-neutral-400">Jadwal yang diminta</p>
            <p class="font-semibold text-neutral-800">{{ tanggalPanjang(form.tanggal) }}, pukul {{ form.jam }} WIB</p>
          </div>
          <div>
            <p class="text-neutral-400">Alamat</p>
            <p class="font-semibold text-neutral-800">{{ form.alamat }}, {{ desaName }}, {{ kecamatanName }}</p>
          </div>
          <dl class="space-y-1 border-t border-neutral-100 pt-3">
            <div v-for="l in chosen" :key="l.id" class="flex justify-between gap-3">
              <dt class="text-neutral-600">{{ l.name }}</dt>
              <dd class="shrink-0">{{ rupiah(l.price) }}</dd>
            </div>
            <div class="flex justify-between gap-3 font-bold text-neutral-900">
              <dt>Subtotal pemeriksaan</dt>
              <dd>{{ rupiah(subtotal) }}</dd>
            </div>
          </dl>
          <AppAlert variant="info">
            Ditambah biaya kunjungan {{ rupiah(options.biaya.dasar) }} untuk {{ options.biaya.jarak_km }} km pertama, lalu
            {{ rupiah(options.biaya.per_km) }} per km berikutnya. Petugas menghitungnya saat konfirmasi. Dibayar saat petugas datang.
          </AppAlert>
          <label class="flex items-start gap-3">
            <input v-model="form.setuju" type="checkbox" class="mt-0.5 size-4 accent-primary-600">
            <span class="text-neutral-700">Saya setuju alamat dan nomor saya dipakai petugas Labkesda untuk kunjungan ini.</span>
          </label>
        </section>

        <AppAlert v-if="errorMessage" variant="error" role="alert">{{ errorMessage }}</AppAlert>

        <div class="flex gap-3">
          <AppButton v-if="step > 1" variant="outline" :disabled="submitting" @click="goTo(step - 1)">Kembali</AppButton>
          <AppButton type="submit" class="flex-1" :loading="submitting">
            {{ step < 4 ? (step === 1 && chosen.length ? `Lanjut · ${rupiah(subtotal)}` : 'Lanjut') : 'Kirim permohonan' }}
          </AppButton>
        </div>
      </form>

      <AppAlert v-else variant="error">{{ errorMessage }}</AppAlert>
    </div>
  </div>
</template>
