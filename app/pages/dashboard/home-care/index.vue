<script setup lang="ts">
import { House, Plus, Phone, Check, XCircle } from 'lucide-vue-next'
import { HOME_CARE_CONTACT, rupiah, tanggalPanjang, type HomeCareItem, type HomeCareOptions } from '~/utils/homeCare'

definePageMeta({ layout: 'dashboard', middleware: 'auth' })

const api = useApi()
const items = ref<HomeCareItem[]>([])
const options = ref<HomeCareOptions | null>(null)
const loading = ref(true)
const errorMessage = ref('')
const successMessage = ref('')
const cancelTarget = ref<HomeCareItem | null>(null)
const cancelling = ref(false)

const steps = [
  { key: 'diajukan', label: 'Permohonan terkirim', hint: 'Petugas memeriksa alamat dan jadwal Anda.' },
  { key: 'dikonfirmasi', label: 'Dikonfirmasi petugas', hint: 'Jadwal dan biaya sudah pasti.' },
  { key: 'dalam_perjalanan', label: 'Petugas berangkat', hint: 'Siapkan KTP dan pembayaran.' },
  { key: 'sampel_diambil', label: 'Sampel diambil', hint: 'Hasil muncul di menu Riwayat setelah disetujui.' },
]
const stage = (item: HomeCareItem) => steps.findIndex((s) => s.key === item.status)
const isClosed = (item: HomeCareItem) => item.status === 'ditolak' || item.status === 'dibatalkan'
const running = computed(() => items.value.some((i) => ['diajukan', 'dikonfirmasi', 'dalam_perjalanan'].includes(i.status)))

async function load() {
  try {
    const [list, opts] = await Promise.all([
      api.get<HomeCareItem[]>('/patient-portal/home-care'),
      api.get<HomeCareOptions>('/patient-portal/home-care/options'),
    ])
    items.value = list
    options.value = opts
    errorMessage.value = ''
  } catch (err) {
    errorMessage.value = err instanceof ApiError ? err.message : 'Gagal memuat data home care'
  } finally {
    loading.value = false
  }
}

async function confirmCancel() {
  if (!cancelTarget.value) return
  cancelling.value = true
  try {
    await api.post(`/patient-portal/home-care/${cancelTarget.value.id}/cancel`, {})
    successMessage.value = 'Permohonan home care dibatalkan.'
  } catch (err) {
    errorMessage.value = err instanceof ApiError ? err.message : 'Gagal membatalkan permohonan'
  } finally {
    cancelling.value = false
    cancelTarget.value = null
    await load()
  }
}

// Status berubah oleh petugas, jadi dimuat ulang saat pasien kembali ke aplikasi.
const onVisible = () => { if (!document.hidden) load() }
onMounted(() => {
  if (useRoute().query.terkirim) successMessage.value = 'Permohonan terkirim. Tunggu konfirmasi petugas lewat WhatsApp.'
  load()
  document.addEventListener('visibilitychange', onVisible)
})
onBeforeUnmount(() => document.removeEventListener('visibilitychange', onVisible))
</script>

<template>
  <div>
    <PageHeader title="Home Care" />
    <div class="space-y-3 px-5 pb-8">
      <AppAlert v-if="successMessage" variant="success">{{ successMessage }}</AppAlert>
      <AppAlert v-if="errorMessage" variant="error">{{ errorMessage }}</AppAlert>

      <div v-if="loading" class="space-y-3">
        <SkeletonBlock class="h-12 w-full" />
        <SkeletonBlock class="h-40 w-full" />
      </div>

      <template v-else>
        <AppButton v-if="options?.aktif && !running" class="w-full" @click="navigateTo('/dashboard/home-care/ajukan')">
          <Plus class="size-4.5" /> Ajukan pemeriksaan di rumah
        </AppButton>
        <div v-else-if="options && !options.aktif" class="rounded-2xl bg-white p-4 shadow-sm shadow-neutral-200/60">
          <p class="text-sm font-semibold text-neutral-800">Pengajuan lewat SiLACARE belum dibuka</p>
          <p class="mt-1 text-sm text-neutral-500">Untuk pemeriksaan di rumah saat ini, hubungi Labkesda lewat WhatsApp atau telepon.</p>
          <a :href="`https://wa.me/${HOME_CARE_CONTACT}`" target="_blank" rel="noopener" class="mt-3 inline-flex items-center gap-2 text-sm font-semibold text-primary-600">
            <Phone class="size-4" /> Hubungi +62 852-5930-6093
          </a>
        </div>

        <div v-if="!items.length && options?.aktif" class="flex flex-col items-center py-10 text-center">
          <House class="size-10 text-neutral-300" />
          <p class="mt-3 text-sm font-semibold text-neutral-700">Belum ada permohonan</p>
          <p class="mt-1 text-sm text-neutral-400">Petugas datang ke rumah untuk mengambil sampel, di wilayah daratan Kabupaten Sumenep.</p>
        </div>

        <article v-for="item in items" :key="item.id" class="rounded-2xl bg-white p-4 shadow-sm shadow-neutral-200/60">
          <p class="font-heading text-base font-bold text-neutral-900">{{ tanggalPanjang(item.tanggal) }}</p>
          <p class="text-sm text-neutral-500">Pukul {{ item.jam }} WIB · {{ item.desa }}, {{ item.kecamatan }}</p>

          <div v-if="isClosed(item)" class="mt-3 flex items-start gap-2 rounded-xl bg-red-50 p-3 text-sm text-red-700">
            <XCircle class="mt-0.5 size-4 shrink-0" />
            <p><span class="font-semibold">{{ item.status === 'ditolak' ? 'Ditolak petugas' : 'Dibatalkan' }}.</span> {{ item.alasan }}</p>
          </div>
          <ol v-else class="mt-4">
            <li v-for="(s, i) in steps" :key="s.key" class="relative flex gap-3 pb-4 last:pb-0" :aria-current="i === stage(item) ? 'step' : undefined">
              <span v-if="i < steps.length - 1" class="absolute left-3 top-6 h-[calc(100%-1.5rem)] w-0.5" :class="i < stage(item) ? 'bg-primary-500' : 'bg-neutral-200'" />
              <span class="relative flex size-6.5 shrink-0 items-center justify-center rounded-full text-xs font-bold"
                :class="i <= stage(item) ? 'bg-primary-600 text-white' : 'bg-neutral-100 text-neutral-400'">
                <Check v-if="i < stage(item) || item.status === 'sampel_diambil'" class="size-3.5" />
                <template v-else>{{ i + 1 }}</template>
              </span>
              <span class="min-w-0">
                <span class="block text-sm font-semibold" :class="i <= stage(item) ? 'text-neutral-900' : 'text-neutral-400'">{{ s.label }}</span>
                <span v-if="i === stage(item)" class="block text-xs text-neutral-500">{{ s.hint }}</span>
              </span>
            </li>
          </ol>

          <dl class="mt-4 space-y-1 border-t border-neutral-100 pt-3 text-sm">
            <div v-for="l in item.layanan" :key="l.id" class="flex justify-between gap-3">
              <dt class="text-neutral-600">{{ l.name }}</dt>
              <dd class="shrink-0 text-neutral-800">{{ rupiah(l.price) }}</dd>
            </div>
            <div class="flex justify-between gap-3">
              <dt class="text-neutral-600">Biaya kunjungan<template v-if="item.jarak_km !== null"> ({{ item.jarak_km }} km)</template></dt>
              <dd class="shrink-0 text-neutral-800">{{ item.biaya_hs === null ? 'Dihitung petugas' : rupiah(item.biaya_hs) }}</dd>
            </div>
            <div v-if="item.total !== null" class="flex justify-between gap-3 font-bold text-neutral-900">
              <dt>Total</dt>
              <dd>{{ rupiah(item.total) }}</dd>
            </div>
          </dl>
          <p v-if="item.petugas" class="mt-2 text-sm text-neutral-500">Petugas: <span class="font-semibold text-neutral-700">{{ item.petugas.name }}</span></p>

          <NuxtLink v-if="item.hasil_siap" :to="`/dashboard/riwayat/${item.surat_id}`" class="mt-3 block rounded-xl bg-secondary-50 p-3 text-center text-sm font-semibold text-secondary-700">
            Lihat hasil pemeriksaan
          </NuxtLink>
          <button v-if="item.can_cancel" type="button" class="mt-3 w-full py-1 text-sm font-semibold text-red-600" @click="cancelTarget = item">Batalkan permohonan</button>
        </article>
      </template>
    </div>

    <Teleport to="body">
      <div v-if="cancelTarget" class="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-4 sm:items-center" @click.self="cancelTarget = null">
        <div role="dialog" aria-modal="true" aria-labelledby="batal-judul" class="w-full max-w-sm rounded-2xl bg-white p-5 shadow-xl">
          <h2 id="batal-judul" class="font-heading text-base font-bold text-neutral-900">Batalkan permohonan home care?</h2>
          <p class="mt-1.5 text-sm text-neutral-500">Jadwal {{ tanggalPanjang(cancelTarget.tanggal) }} pukul {{ cancelTarget.jam }} WIB akan dibatalkan.</p>
          <div class="mt-4 grid grid-cols-2 gap-3">
            <AppButton variant="outline" :disabled="cancelling" @click="cancelTarget = null">Tidak jadi</AppButton>
            <AppButton variant="secondary" :loading="cancelling" @click="confirmCancel">Ya, batalkan</AppButton>
          </div>
        </div>
      </div>
    </Teleport>
  </div>
</template>
