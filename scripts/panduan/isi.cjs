// Isi panduan bergambar SiLaCare. Satu sumber untuk halaman panduan, website, dan PDF.
// Tiap langkah: [id gambar, judul id, teks id, judul en, teks en]
module.exports = [
  {
    key: 'akun',
    title: ['Membuat dan masuk ke akun', 'Create your account and sign in'],
    intro: ['Pernah berobat ke Labkesda atau belum, pendaftarannya lewat tombol yang sama.', 'Whether or not you have visited Labkesda before, you start from the same button.'],
    steps: [
      ['akun-1', 'Tekan Daftar Akun', 'Buka silacare.labkesdasumenep.id, lalu tekan tombol Daftar Akun SiLACARE.', 'Tap Register', 'Open silacare.labkesdasumenep.id and tap Daftar Akun SiLACARE.'],
      ['akun-2', 'Isi NIK dan nomor HP', 'Ketik 16 angka NIK sesuai KTP dan nomor HP yang aktif di WhatsApp, lalu tekan Lanjutkan.', 'Enter your ID and phone number', 'Type the 16-digit ID number (NIK) and a phone number that has WhatsApp, then tap Lanjutkan.'],
      ['akun-3', 'Pasien lama: masukkan kode OTP', 'Kode 6 angka dikirim lewat WhatsApp. Ketik kodenya lalu tekan Verifikasi. Bila nomor lama tidak aktif, tekan Klaim lewat Email.', 'Returning patient: enter the OTP', 'A 6-digit code arrives on WhatsApp. Type it and tap Verifikasi. If your old number is inactive, tap Klaim lewat Email.'],
      ['akun-4', 'Pasien lama: buat kata sandi', 'Isi kata sandi minimal 8 karakter dua kali, lalu tekan Aktifkan Akun.', 'Returning patient: set a password', 'Enter a password of at least 8 characters twice, then tap Aktifkan Akun.'],
      ['akun-5', 'Pasien baru: foto KTP', 'Bila NIK belum terdaftar, foto KTP lewat Kamera atau Galeri. Tidak punya KTP? Tekan Tidak Memiliki KTP.', 'New patient: photograph your ID card', 'If your ID number is not registered, photograph your ID card. No card? Tap Tidak Memiliki KTP.'],
      ['akun-6', 'Pasien baru: lengkapi data', 'Periksa data, isi alamat dan kata sandi, lalu tekan Daftar Sekarang.', 'New patient: complete your details', 'Check your details, add your address and a password, then tap Daftar Sekarang.'],
      ['akun-7', 'Masuk di lain waktu', 'Ketik nomor HP dan kata sandi, lalu tekan Masuk.', 'Signing in later', 'Type your phone number and password, then tap Masuk.'],
    ],
  },
  {
    key: 'antrean',
    title: ['Antrean online', 'Online queue'],
    intro: ['Pilih jadwal dari rumah, datang sesuai jam, lalu bayar tunai di Labkesda.', 'Choose a time from home, arrive on schedule and pay in cash at Labkesda.'],
    steps: [
      ['antrean-1', 'Buka Antrean Online', 'Di Beranda, tekan Antrean Online.', 'Open the online queue', 'On the home screen, tap Antrean Online.'],
      ['antrean-2', 'Buat janji baru', 'Tekan Buat Janji Baru.', 'Make a new booking', 'Tap Buat Janji Baru.'],
      ['antrean-3', 'Pilih tanggal, jam, dan pemeriksaan', 'Isi tanggal dan jam kedatangan, lalu pilih pemeriksaan.', 'Pick a date, time and tests', 'Enter your arrival date and time, then choose the tests.'],
      ['antrean-4', 'Konfirmasi janji', 'Periksa totalnya, lalu tekan Konfirmasi Janji.', 'Confirm the booking', 'Check the total, then tap Konfirmasi Janji.'],
      ['antrean-5', 'Tunjukkan QR saat datang', 'Janji Anda tampil beserta nomor antrean dan kode QR. Tunjukkan kepada petugas saat tiba.', 'Show the QR code when you arrive', 'Your booking shows a queue number and QR code. Show it to the staff when you arrive.'],
    ],
  },
  {
    key: 'home-care',
    title: ['Home care: diperiksa di rumah', 'Home care: tests at home'],
    intro: ['Petugas datang mengambil sampel. Untuk wilayah daratan Kabupaten Sumenep, kunjungan mulai pukul 08.00 sampai 20.00 WIB. Menu ini bisa dipakai setelah layanan dibuka.', 'An officer comes to take your sample. For mainland Sumenep Regency, visits start between 08:00 and 20:00 WIB. The menu works once the service is opened.'],
    steps: [
      ['hc-1', 'Buka menu Home Care', 'Di Beranda, tekan Home Care.', 'Open Home Care', 'On the home screen, tap Home Care.'],
      ['hc-2', 'Mulai pengajuan', 'Tekan Ajukan pemeriksaan di rumah.', 'Start a request', 'Tap Ajukan pemeriksaan di rumah.'],
      ['hc-3', 'Pilih pemeriksaan', 'Centang pemeriksaan yang diperlukan, lalu tekan Lanjut.', 'Choose the tests', 'Tick the tests you need, then tap Lanjut.'],
      ['hc-4', 'Isi alamat', 'Pilih kecamatan dan desa, tulis alamat beserta patokan, pastikan nomor WhatsApp benar, lalu tekan Lanjut.', 'Enter your address', 'Pick district and village, write the address with a landmark, check your WhatsApp number, then tap Lanjut.'],
      ['hc-5', 'Pilih tanggal dan jam', 'Tekan tanggal, lalu jam kunjungan, lalu Lanjut.', 'Pick a date and time', 'Tap a date, then a visit time, then Lanjut.'],
      ['hc-6', 'Periksa lalu kirim', 'Centang persetujuan, lalu tekan Kirim permohonan.', 'Review and send', 'Tick the consent box, then tap Kirim permohonan.'],
      ['hc-7', 'Tunggu konfirmasi', 'Status Permohonan terkirim. Petugas akan menghubungi lewat WhatsApp. Anda masih bisa membatalkan.', 'Wait for confirmation', 'The status shows your request was sent. An officer contacts you on WhatsApp. You can still cancel.'],
      ['hc-8', 'Jadwal dikonfirmasi', 'Total biaya dan nama petugas sudah tampil. Siapkan KTP dan pembayaran tunai atau QRIS.', 'Visit confirmed', 'The total cost and officer name are shown. Have your ID card and cash or QRIS ready.'],
    ],
  },
  {
    key: 'hasil',
    title: ['Melihat hasil pemeriksaan', 'View your results'],
    intro: ['Hasil muncul setelah diperiksa dan disetujui petugas.', 'Results appear after they are checked and approved.'],
    steps: [
      ['hasil-1', 'Buka Riwayat', 'Tekan Riwayat di bagian bawah layar.', 'Open History', 'Tap Riwayat at the bottom of the screen.'],
      ['hasil-2', 'Pilih pemeriksaan', 'Tekan tanggal pemeriksaan yang ingin dilihat.', 'Choose a visit', 'Tap the visit you want to see.'],
      ['hasil-3', 'Unduh PDF resmi', 'Tekan Lihat / Unduh PDF Resmi. Bawa hasilnya ke dokter untuk dinilai.', 'Download the official PDF', 'Tap Lihat / Unduh PDF Resmi. Take the results to your doctor.'],
    ],
  },
  {
    key: 'cfd',
    title: ['Pemeriksaan gratis Car Free Day', 'Free Car Free Day checks'],
    intro: ['Setiap Minggu mulai pukul 07.00 di Taman Bunga, depan Gedung MPP.', 'Every Sunday from 07:00 at Taman Bunga, in front of the MPP building.'],
    steps: [
      ['cfd-1', 'Tekan Daftar CFD', 'Di halaman awal, tekan Daftar Pemeriksaan Gratis CFD.', 'Tap the CFD button', 'On the first screen, tap Daftar Pemeriksaan Gratis CFD.'],
      ['cfd-2', 'Isi NIK', 'Masukkan NIK untuk mengecek apakah Anda bisa diperiksa, lalu ikuti petunjuknya.', 'Enter your ID number', 'Enter your ID number to check eligibility, then follow the prompts.'],
    ],
    notes: [
      ['Pilih satu pemeriksaan tambahan per kunjungan: asam urat atau kolesterol.', 'Choose one extra test per visit: uric acid or cholesterol.'],
      ['Gula darah dan tekanan darah selalu disertakan.', 'Blood sugar and blood pressure are always included.'],
      ['Setiap jenis pemeriksaan berjeda 28 hari. Kuota harian terbatas.', 'Each test type has a 28-day interval. Daily slots are limited.'],
    ],
  },
  {
    key: 'data',
    title: ['Melengkapi data diri', 'Complete your profile'],
    intro: ['Data yang lengkap mempercepat pelayanan. Perubahan diperiksa petugas lebih dulu.', 'Complete data speeds up service. Changes are reviewed by staff first.'],
    steps: [
      ['data-1', 'Buka Akun', 'Di halaman Akun, tekan Update Informasi Pasien.', 'Open your account', 'On the Akun page, tap Update Informasi Pasien.'],
      ['data-2', 'Lengkapi dan ajukan', 'Isi data yang masih kosong, lalu ajukan perubahan di bagian bawah.', 'Fill in and submit', 'Fill in the missing fields, then submit at the bottom.'],
    ],
  },
]
