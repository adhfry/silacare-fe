<script setup lang="ts">
import { ChevronDown, Download, X } from 'lucide-vue-next'
// Dibuat oleh scripts/panduan/buat.cjs; jangan disunting langsung.
import sections from '~/utils/panduanData.json'

// Layout guest supaya bisa dibuka sebelum maupun sesudah masuk.
definePageMeta({ layout: 'guest' })

usePageSeo({
  title: 'Panduan SiLACARE',
  description: 'Panduan bergambar SiLACARE: membuat akun, antrean online, home care, melihat hasil, pemeriksaan gratis Car Free Day, dan melengkapi data diri.',
})

const open = ref<string | null>('akun')
const zoom = ref<{ img: string; title: string } | null>(null)

// /panduan#home-care membuka bagian yang dituju.
onMounted(async () => {
  const key = useRoute().hash.slice(1)
  if (!sections.some((s) => s.key === key)) return
  open.value = key
  await nextTick()
  document.getElementById(key)?.scrollIntoView()
})
const toggle = (key: string) => { open.value = open.value === key ? null : key }
</script>

<template>
  <div class="flex flex-1 flex-col py-6">
    <div class="mb-6 text-center">
      <h1 class="font-heading text-xl font-bold text-neutral-900">Panduan SiLACARE</h1>
      <p class="mt-1.5 text-sm text-neutral-500">Ikuti panah merah pada setiap gambar. Ketuk gambar untuk memperbesar.</p>
      <a href="/panduan/panduan-silacare.pdf" download
        class="mt-4 inline-flex items-center gap-2 rounded-xl bg-primary-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm shadow-primary-600/25 active:scale-[0.98]">
        <Download class="size-4" /> Unduh Panduan (PDF)
      </a>
    </div>

    <div class="space-y-3 pb-8">
      <section v-for="(s, i) in sections" :id="s.key" :key="s.key" class="scroll-mt-4 overflow-hidden rounded-2xl bg-white shadow-sm shadow-neutral-200/60">
        <h2>
          <button type="button" class="flex w-full items-center gap-3 p-4 text-left" :aria-expanded="open === s.key" @click="toggle(s.key)">
            <span class="flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary-50 text-sm font-bold text-primary-600">{{ i + 1 }}</span>
            <span class="min-w-0 flex-1 text-sm font-semibold text-neutral-800">{{ s.title.id }}</span>
            <ChevronDown class="size-4.5 shrink-0 text-neutral-300 transition-transform" :class="{ 'rotate-180': open === s.key }" />
          </button>
        </h2>
        <div v-if="open === s.key" class="border-t border-neutral-100 p-4">
          <p class="text-sm text-neutral-600">{{ s.intro.id }}</p>
          <ol class="mt-4 space-y-6">
            <li v-for="(step, n) in s.steps" :key="step.img">
              <div class="flex gap-3">
                <span class="flex size-6 shrink-0 items-center justify-center rounded-full bg-primary-600 text-xs font-bold text-white">{{ n + 1 }}</span>
                <div>
                  <h3 class="text-sm font-bold text-neutral-900">{{ step.title.id }}</h3>
                  <p class="mt-0.5 text-sm text-neutral-600">{{ step.text.id }}</p>
                </div>
              </div>
              <button type="button" class="mx-auto mt-3 block w-60" :aria-label="`Perbesar gambar: ${step.title.id}`" @click="zoom = { img: step.img, title: step.title.id }">
                <img :src="`/panduan/${step.img}.jpg`" :alt="`${step.title.id}, ditandai panah merah`" width="585" height="1140" loading="lazy" class="rounded-xl border border-neutral-200 shadow-sm">
              </button>
            </li>
          </ol>
          <ul v-if="s.notes.length" class="mt-4 list-disc space-y-1 pl-5 text-sm text-neutral-600">
            <li v-for="note in s.notes" :key="note.id">{{ note.id }}</li>
          </ul>
        </div>
      </section>
    </div>

    <Teleport to="body">
      <div v-if="zoom" role="dialog" aria-modal="true" :aria-label="zoom.title" class="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-3" @click="zoom = null" @keydown.esc="zoom = null">
        <img :src="`/panduan/${zoom.img}.jpg`" :alt="zoom.title" class="max-h-full max-w-full rounded-xl">
        <button type="button" autofocus aria-label="Tutup" class="absolute right-3 top-3 flex size-11 items-center justify-center rounded-full bg-white text-neutral-700"><X class="size-5" /></button>
      </div>
    </Teleport>
  </div>
</template>
