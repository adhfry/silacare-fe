# Panduan bergambar

Membuat ulang gambar (berpanah merah), `app/utils/panduanData.json`, `public/panduan/panduan-silacare.pdf`,
dan salinannya untuk website publik. Semua data di layar rekaan (API dipalsukan).

    npm run build
    NUXT_PUBLIC_API_BASE=http://mock.test/api PORT=3002 node .output/server/index.mjs
    npm i --no-save puppeteer-core && node scripts/panduan/buat.cjs

Teks langkah ada di `isi.cjs`; cara mencapai tiap layar di `buat.cjs`.
