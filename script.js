// --- INISIALISASI DATA ---
// Cek apakah ada data di localStorage? Jika tidak, buat array kosong.
let karyawan = JSON.parse(localStorage.getItem('karyawan')) || [];
let jadwal = JSON.parse(localStorage.getItem('jadwal')) || [];

// --- ELEMEN DOM ---
const inputNama = document.getElementById('nama-karyawan');
const inputPosisi = document.getElementById('posisi-karyawan');
const selectKaryawan = document.getElementById('pilih-karyawan');
const inputTanggal = document.getElementById('tanggal-shift');
const inputMasuk = document.getElementById('jam-masuk');
const inputKeluar = document.getElementById('jam-keluar');
const alertBox = document.getElementById('alert-box');
const tbody = document.getElementById('list-jadwal');
const filterKaryawan = document.getElementById('filter-karyawan');

// --- 1. FITUR KARYAWAN ---

function tambahKaryawan() {
    const nama = inputNama.value.trim();
    const posisi = inputPosisi.value.trim();

    if (!nama || !posisi) {
        showAlert("Nama dan Posisi wajib diisi!", "error");
        return;
    }

    const idBaru = Date.now(); // ID unik sederhana pakai timestamp
    karyawan.push({ id: idBaru, nama, posisi });
    
    simpanData();
    showAlert(`Berhasil menambahkan ${nama}`, "success");
    inputNama.value = "";
    inputPosisi.value = "";
    renderDropdown();
    updateStats();
}

function renderDropdown() {
    // Render dropdown di form Admin
    selectKaryawan.innerHTML = '<option value="">-- Pilih Karyawan --</option>';
    // Render dropdown di Filter Dashboard
    filterKaryawan.innerHTML = '<option value="all">Semua Karyawan</option>';

    karyawan.forEach(k => {
        const option = `<option value="${k.id}">${k.nama} (${k.posisi})</option>`;
        selectKaryawan.innerHTML += option;
        filterKaryawan.innerHTML += option;
    });
}

// --- 2. FITUR JADWAL (CORE LOGIC) ---

function tambahJadwal() {
    const karyawanId = selectKaryawan.value;
    const tanggal = inputTanggal.value;
    const masuk = inputMasuk.value;
    const keluar = inputKeluar.value;

    // A. Validasi Input Dasar
    if (!karyawanId || !tanggal || !masuk || !keluar) {
        showAlert("Semua kolom jadwal harus diisi lengkap.", "error");
        return;
    }

    // B. Validasi Logika Waktu (UX Manusiawi)
    if (masuk >= keluar) {
        showAlert("Jam pulang tidak masuk akal (harus lebih besar dari jam masuk).", "error");
        return;
    }

    // C. Cek Bentrok Jadwal (CONFLICT DETECTION)
    // Filter jadwal orang tersebut di tanggal yang sama
    const jadwalExisting = jadwal.filter(j => j.karyawanId == karyawanId && j.tanggal === tanggal);
    
    const isBentrok = jadwalExisting.some(j => {
        // Logika overlap: (StartA < EndB) && (EndA > StartB)
        // Kita bandingkan string jam "08:00" secara leksikografis (aman untuk format ISO time)
        return (masuk < j.keluar && keluar > j.masuk);
    });

    if (isBentrok) {
        const detailKaryawan = karyawan.find(k => k.id == karyawanId);
        showAlert(`Gagal! ${detailKaryawan.nama} sudah punya shift di jam tersebut.`, "error");
        return;
    }

    // Jika Lolos semua validasi
    jadwal.push({
        id: Date.now(),
        karyawanId,
        tanggal,
        masuk,
        keluar
    });

    simpanData();
    showAlert("Jadwal berhasil dijadwalkan.", "success");
    renderJadwal();
    updateStats();
}

function hapusJadwal(id) {
    if(confirm("Hapus jadwal ini?")) {
        jadwal = jadwal.filter(j => j.id != id);
        simpanData();
        renderJadwal();
        updateStats();
    }
}

// --- 3. RENDERING & UI ---

function renderJadwal() {
    tbody.innerHTML = "";
    
    // Ambil nilai filter
    const filterId = filterKaryawan.value;
    const filterTgl = document.getElementById('filter-tanggal').value;

    // Urutkan jadwal berdasarkan tanggal, lalu jam masuk
    let listUrut = jadwal.sort((a, b) => {
        return a.tanggal.localeCompare(b.tanggal) || a.masuk.localeCompare(b.masuk);
    });

    // Terapkan Filter
    if (filterId !== "all") {
        listUrut = listUrut.filter(j => j.karyawanId == filterId);
    }
    if (filterTgl) {
        listUrut = listUrut.filter(j => j.tanggal === filterTgl);
    }

    const emptyState = document.getElementById('empty-state');
    if (listUrut.length === 0) {
        emptyState.classList.remove('hidden');
    } else {
        emptyState.classList.add('hidden');
    }

    listUrut.forEach(j => {
        const k = karyawan.find(kar => kar.id == j.karyawanId);
        if (!k) return; // Skip jika karyawan sudah dihapus

        // Hitung durasi (Simple)
        const jamMasuk = parseInt(j.masuk.split(':')[0]);
        const jamKeluar = parseInt(j.keluar.split(':')[0]);
        const durasi = jamKeluar - jamMasuk;

        const row = `
            <tr>
                <td>${formatTanggal(j.tanggal)}</td>
                <td style="font-weight:600; color:var(--navy);">${k.nama}</td>
                <td><span style="background:#e0f2fe; color:#0369a1; padding:2px 8px; border-radius:4px; font-size:0.8rem;">${k.posisi}</span></td>
                <td>${j.masuk} - ${j.keluar}</td>
                <td>${durasi} Jam</td>
                <td>
                    <button class="btn-hapus" onclick="hapusJadwal(${j.id})">Hapus</button>
                </td>
            </tr>
        `;
        tbody.innerHTML += row;
    });
}

function updateStats() {
    document.getElementById('total-karyawan').innerText = karyawan.length;
    document.getElementById('total-shift').innerText = jadwal.length;
}

// --- UTILS ---

function simpanData() {
    localStorage.setItem('karyawan', JSON.stringify(karyawan));
    localStorage.setItem('jadwal', JSON.stringify(jadwal));
}

function showAlert(msg, type) {
    alertBox.className = `alert alert-${type}`;
    alertBox.innerText = msg;
    alertBox.classList.remove('hidden');

    // Hilang otomatis setelah 3 detik
    setTimeout(() => {
        alertBox.classList.add('hidden');
    }, 3000);
}

function formatTanggal(tglStr) {
    // Ubah 2023-10-01 jadi format lokal (Senin, 1 Oktober 2023)
    const options = { weekday: 'short', year: 'numeric', month: 'short', day: 'numeric' };
    return new Date(tglStr).toLocaleDateString('id-ID', options);
}

function gantiRole() {
    const role = document.getElementById('role-select').value;
    const adminPanel = document.getElementById('admin-panel');
    const deleteButtons = document.querySelectorAll('.btn-hapus');

    if (role === 'karyawan') {
        adminPanel.style.display = 'none';
        // Sembunyikan tombol hapus jika karyawan (simulasi)
        document.body.classList.add('mode-karyawan');
    } else {
        adminPanel.style.display = 'block';
        document.body.classList.remove('mode-karyawan');
    }
}

// --- INIT SAAT LOAD ---
renderDropdown();
renderJadwal();
updateStats();