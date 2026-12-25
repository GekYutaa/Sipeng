/* =====================================================================
   SIPENG (versi demo) — demo.js
   Yang khusus ada di demo: sandal Ni Luh, palang ke utara, akhir yang
   menggantung, layar penutup, saran lewat WhatsApp, dan kembali ke
   judul kalau game ditinggal.
   ===================================================================== */
'use strict';
(() => {
  // ---------- yang gampang diganti ----------
  // Nomor WhatsApp penerima saran: pakai 62 di depan, tanpa 0, spasi, atau tanda hubung.
  const WHATSAPP = '6282242836058';
  // Kembali ke judul kalau tidak disentuh selama ini (detik). 0 = tidak pernah.
  const DITINGGAL = 90;

  const S = SIPENG,
    A = S.suara,
    P = S.TEMPAT,
    C = S.cerita,
    { campur, halus } = S,
    PI = Math.PI,
    V3 = THREE.Vector3,
    $ = id => document.getElementById(id);
  let J, G, W, K;
  const pasangDulu = C.pasang;
  C.pasang = m => {
    pasangDulu(m);
    J = m;
    ({ G, W, K } = J);
  };

  // Tokoh dengan sikap khusus dibuat saat pertama kali dibutuhkan.
  C.tokoh = n => {
    if (!G.orang[n]) {
      G.orang[n] = new S.Warga(G.pabrik, S.TOKOH3D[n]);
      G.orang[n].grup.visible = false;
      G.adegan.add(G.orang[n].grup);
    }
    return G.orang[n];
  };
  C.sembunyikanSemua = () => {
    for (const k in G.orang) {
      const o = G.orang[k];
      o.grup.visible = false;
      o.pandang = null;
      o.jalan = 0;
    }
    G.leak.grup.visible = false;
  };
  C.puncak = null;

  // =====================================================================
  //  SANDAL DAN PALANG
  // =====================================================================
  const PALANG = P.palang.find(q => q.utama);
  // Palang baru dibuka setelah semua petunjuk terkumpul dan jejaknya ketemu.
  const siapUtara = () => C.data.sandal && C.data.petunjuk.length === C.URUT.length;

  C.titikAkhir = () => [
    {
      x: P.ogoh.x - 2.7,
      z: P.ogoh.z - 0.8,
      r: 1.9,
      label: 'Lihat sandal',
      aksi() {
        const D = C.data,
          kenal = D.petunjuk.length > 0;
        J.kata(kenal ? 'w_sandal1' : 'w_sandal0');
        if (!kenal || D.sandal) return;
        D.sandal = true;
        C.bunyiDapat();
        J.kabar('Jejak ditemukan', 'Sandal Ni Luh. Jejaknya mengarah ke utara.', 3600);
        const n = J.nomor();
        setTimeout(() => J.berlaku(n) && J.tujuan(C.tujuan()), 3800);
        // satu kejaran lagi di jalan menuju palang
        if (siapUtara() && D.kejar < 4) C.pemburu.jadwal(12);
        J.simpanRonda();
      },
      bila: () => !C.pemburu.aktif
    },
    ...P.palang.map(q => ({
      x: q.x,
      z: q.z + 1.1,
      r: q.utama ? 3 : 2.2,
      get label() {
        return q.utama && siapUtara() ? 'Buka palang' : 'Lihat palang';
      },
      aksi() {
        if (!siapUtara()) J.kata('w_palang');
        else if (q.utama) C.bukaPalang();
        else J.tujuan(C.tujuan());
      },
      bila: () => !C.pemburu.aktif
    }))
  ];

  // =====================================================================
  //  AKHIR YANG MENGGANTUNG
  // =====================================================================
  let senterJatuh = null; // senter Wayan yang tertinggal di jalan
  function buatSenterJatuh() {
    const g = new THREE.Group(),
      b = S.adonanDesa(),
      hitam = () => [0.05, 0.05, 0.055],
      logam = () => [0.5, 0.5, 0.52];
    // badan senter rebah, kepalanya ke arah +z
    b.miring(PI / 2, 0, 0);
    b.putar(
      'polos',
      0,
      0,
      0,
      [
        [0, -0.13],
        [0.022, -0.128],
        [0.024, -0.11],
        [0.022, 0.05],
        [0.038, 0.085],
        [0.04, 0.128],
        [0.034, 0.128]
      ],
      18,
      { warna: hitam }
    );
    for (const [y, r, t] of [
      [-0.1, 0.0255, 0.012],
      [0.04, 0.0245, 0.01],
      [0.118, 0.042, 0.012]
    ])
      b.putar(
        'logam',
        0,
        y,
        0,
        [
          [r - 0.003, 0],
          [r, 0.002],
          [r, t - 0.002],
          [r - 0.003, t]
        ],
        18,
        { warna: logam }
      );
    b.tarik();
    b.selesai(g, G.bahan);
    const kaca = new THREE.Mesh(
      new THREE.CircleGeometry(0.035, 20),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(1.7, 1.35, 0.85) })
    );
    kaca.position.z = 0.127;
    g.add(kaca);
    G.adegan.add(g);
    return g;
  }

  C.bukaPalang = async () => {
    if (J.keadaan !== 'main') return;
    const n = J.adegan('film'),
      T = G.leak,
      p = C.pemburu,
      tegak = J.potret(),
      Z = PALANG.z;
    J.masukFilm();
    document.body.classList.add('film');
    p.hilang();
    p.cekam = 0;
    C.puncak = { fase: 'demo' };
    A.siapkanKata(['w_utara', 'w_luh', 'leak_pulang', 'w_tahu']);
    W.vx = W.vz = W.laju = 0;
    J.tirai(1, 0.35);
    if (!(await J.jeda(480, n))) return;

    // 1. di depan palang, dilihat dari sisi utaranya
    Object.assign(W, { x: 0, y: 0.02, z: Z + 1.05, yaw: 0, senter: true });
    K.yaw = 0;
    K.arahFilm = new V3(0.12, -0.95, -1).normalize(); // senter ke tanah
    K.pandang = new V3(0.2, 1.62, Z - 8); // matanya ke utara
    C.isi = 0.75;
    K.isiDi = new V3(0.7, 1.5, Z - 0.1);
    J.film(
      // dari depan, di antara dua penyangga palang
      [
        [
          [0.12, 1.66, Z - (tegak ? 2.5 : 2.2)],
          [0.05, tegak ? 1.36 : 1.42, Z + 1]
        ],
        [
          [0.08, 1.66, Z - (tegak ? 2.1 : 1.8)],
          [0.03, tegak ? 1.4 : 1.46, Z + 1]
        ]
      ],
      5,
      { fov: tegak ? 46 : 36, langsung: true }
    );
    J.tirai(0, 0.6);
    if (!(await J.jeda(700, n))) return;
    await J.kata('w_utara');
    if (!J.berlaku(n)) return;
    J.tirai(1, 0.3);
    if (!(await J.jeda(400, n))) return;
    A.bunyi('derit', { v: 0.9, laju: 0.5, gema: 0.15 });
    A.bunyi('dentum', { v: 0.4, laju: 1.4, tunda: 0.55 });
    G.desa.palang[1].rotation.y = -1.2; // belahan kanan terayun ke utara
    C.isi = 0;
    K.isiDi = null;
    if (!(await J.jeda(900, n))) return;

    // 2. masuk ke jalan yang gelap. Jangkriknya berhenti, lalu ada yang menangis.
    K.pandang = null;
    W.x = 0.35;
    W.z = Z - 0.4;
    K.arahFilm = new V3(0, -0.14, -1).normalize();
    let laju = 1.15;
    C.gerakFilm = dt => {
      W.z -= laju * dt;
      W.laju = laju;
    };
    const ikut = kam => {
      kam.position.set(W.x + (tegak ? 0.5 : 0.95), 1.74, W.z + (tegak ? 3.1 : 2.5));
      kam.lookAt(W.x - 0.25, 1.38, W.z - 6);
      G.wayan.grup.visible = true;
    };
    ikut.fov = tegak ? 62 : 46;
    ikut.langsung = true;
    K.film = ikut;
    A.hening(9999, 0.35);
    J.kabut(0.02, 0.5);
    J.tirai(0, 0.7);
    if (!(await J.jeda(2300, n))) return;
    A.bunyi('tangis', { di: { x: 0.4, y: 0.8, z: W.z - 15 }, dekat: 9, v: 1, gema: 0.6 });
    if (!(await J.jeda(900, n))) return;
    laju = 0;
    await J.kata('w_luh');
    if (!(await J.jeda(1000, n))) return;

    // 3. senternya berkedip, lalu mati
    for (const [nyala, ms] of [
      [0, 80],
      [1, 140],
      [0, 60],
      [1, 520],
      [0, 70],
      [1, 90],
      [0, 700]
    ]) {
      W.senter = !!nyala;
      A.bunyi('klik', { v: 0.3, laju: 0.6 });
      if (!(await J.jeda(ms, n))) return;
    }
    A.bunyi('jantung', { v: 0.7 });
    if (!(await J.jeda(850, n))) return;
    A.bunyi('jantung', { v: 0.9 });
    J.tirai(1, 0.12);
    if (!(await J.jeda(420, n))) return;

    // 4. dari mata Wayan: dia sudah berdiri di depannya
    C.gerakFilm = null;
    const mata = new V3(W.x, 1.6, W.z),
      kepala = new V3();
    let t = 0,
      terang = 0,
      dekat = 0; // 0 berdiri diam, 1 mencondong ke arah Wayan
    T.grup.visible = true;
    const f = (kam, dt) => {
      t += dt;
      dekat = halus(1.1, 5.4, t);
      T.pandang = mata;
      T.taruh(mata.x + 0.05, 0.02, mata.z - campur(2.05, 1.3, dekat), PI);
      T.perbarui(dt, { laju: 0.1, julur: halus(3.2, 5.2, t) * 0.5 });
      T.mata(terang);
      T.kepala.getWorldPosition(kepala);
      kam.position.set(mata.x + Math.sin(t * 1.9) * 0.012, mata.y + Math.sin(t * 2.6) * 0.012, mata.z);
      kam.lookAt(kepala.x, kepala.y + 0.02, kepala.z);
      G.wayan.grup.visible = false;
    };
    f.fov = tegak ? 62 : 48;
    f.langsung = true;
    K.film = f;
    K.arahFilm = new V3(0, -0.02, -1).normalize();
    W.senter = false;
    J.pajananKali(0.8);
    J.tirai(0, 0.1);
    if (!(await J.jeda(520, n))) return;
    // kilatan pendek dari senter memperlihatkan sosoknya
    W.senter = true;
    A.bunyi('klik', { v: 0.4, laju: 0.6 });
    A.bunyi('desing', { v: 0.7 });
    if (!(await J.jeda(200, n))) return;
    W.senter = false;
    A.bunyi('dentum', { v: 0.9 });
    if (!(await J.jeda(520, n))) return;
    C.isi = 0.5;
    K.isiDi = new V3(mata.x + 0.6, 1.1, mata.z - 0.75);
    p.dengung = A.ulang('geram', { di: { x: mata.x, y: 1.6, z: mata.z - 1.8 }, dekat: 3.4, v: 0.5 });
    const buka = setInterval(() => (terang = Math.min(1, terang + 0.09)), 50);
    p.cekam = 0.7;
    if (!(await J.jeda(650, n))) return clearInterval(buka);
    await J.kata('leak_pulang', { di: { x: mata.x, y: 1.7, z: mata.z - 1.6 }, dekat: 7, v: 1.3, gema: 0.2 });
    clearInterval(buka);
    if (!J.berlaku(n)) return;
    // 5. gelap
    J.tirai(1, 0.04);
    p.dengung?.henti(0.05);
    p.dengung = null;
    A.bunyi('dentum', { v: 1, laju: 0.8 });
    p.cekam = 0;
    if (!(await J.jeda(1300, n))) return;
    T.grup.visible = false;
    C.isi = 0;
    K.isiDi = null;
    await J.kata('w_tahu');
    if (!(await J.jeda(700, n))) return;
    A.bunyi('gong', { v: 0.7, gema: 0.5, jalur: A.musik });
    await J.tulisan('Bersambung di versi lengkap.', 2800);
    if (!J.berlaku(n)) return;

    // 6. pagi masih jauh, senternya tertinggal di jalan
    pasangSenterJatuh();
    [4, 3, 2, 0].forEach((q, i) => A.bunyi('nada' + q, { v: 0.22, gema: 0.6, tunda: 0.4 + i * 0.6, jalur: A.musik }));
    A.aturSerangga(0.5, 4);
    J.tirai(0, 1.6);
    if (!(await J.jeda(3200, n))) return;
    C.tamat();
  };

  // Senter menyala sendirian di jalan, Wayan tidak ada.
  function pasangSenterJatuh() {
    senterJatuh ??= buatSenterJatuh();
    const x = -0.12,
      z = PALANG.z - 3.6,
      a = 1.12, // ke timur laut, menjauhi kamera
      tegak = J.potret(),
      arah = new V3(Math.sin(a), -0.055, Math.cos(a)).normalize();
    senterJatuh.visible = true;
    senterJatuh.position.set(x, 0.06, z);
    senterJatuh.rotation.set(0, a, 0);
    // sinarnya menyapu batu jalan yang basah
    G.kunciCahaya = {
      ke: new V3(x, 0.09, z).addScaledVector(arah, 3.15),
      arah: arah.clone().negate(),
      jauh: 3,
      sudut: 0.5,
      kuat: 1.6,
      warna: [1, 0.83, 0.6],
      near: 0.1
    };
    K.pandang = null;
    W.senter = false;
    W.x = 0;
    W.z = PALANG.z + 9;
    J.pajananKali(1.1);
    J.kabut(0.014, 1);
    let t = 0;
    const f = (kam, dt) => {
      t += dt;
      kam.position.set((tegak ? -0.02 : -0.05) + Math.sin(t * 0.12) * 0.03, 0.36, z - (tegak ? 1.1 : 0.9));
      kam.lookAt(tegak ? 0.18 : 0.34, tegak ? 0.4 : 0.26, z + 2.2);
      G.wayan.grup.visible = false;
    };
    f.fov = tegak ? 66 : 50;
    f.langsung = true;
    K.film = f;
  }

  // Dipanggil saat meninggalkan bagian akhir.
  C.bersihkanAkhir = () => {
    C.puncak = null;
    if (senterJatuh) senterJatuh.visible = false;
    for (const g of G.desa?.palang || []) g.rotation.y = 0;
    if (!G.adegan) return;
    C.gerakFilm = null;
    C.isi = 0;
    K.isiDi = K.arahFilm = null;
    G.kunciCahaya = null;
    J.kabut(0);
    J.pajananKali(1);
  };
  // Desa dibangun ulang setelah mutu grafis diganti.
  C.lupakanAkhir = () => (senterJatuh = null);

  // =====================================================================
  //  LAYAR PENUTUP DAN SARAN
  // =====================================================================
  const menitMain = () => Math.max(1, Math.round(C.data.detik / 60));
  let selesai = false;
  C.tamat = () => {
    const D = C.data,
      d = $('tamat-angka');
    selesai = true;
    d.textContent = '';
    for (const [k, v] of [
      ['Rumah dibantu', `${C.rumahSelesai()} dari ${C.KISAH.length}`],
      ['Lentera padam', `${D.lentera.length} dari ${P.lentera.length}`],
      ['Tertangkap', D.jatuh + ' kali'],
      ['Lama main', menitMain() + ' menit']
    ]) {
      const t = document.createElement('dt'),
        u = document.createElement('dd');
      t.textContent = k;
      u.textContent = v;
      d.append(t, u);
    }
    J.adegan('tamat');
    J.lapis();
    J.hapusSimpanan();
    J.bukaPanel('tamat');
  };

  // Keterangan perangkat, supaya masalahnya gampang dicari. Pengirim bisa menghapusnya sebelum mengirim.
  function perangkat() {
    const app = S.hp.info(),
      u = navigator.userAgent,
      cari = (...d) => d.find(([r]) => r.test(u))?.[1],
      alat =
        cari([/Android/, 'HP Android'], [/iPhone/, 'iPhone'], [/iPad/, 'iPad'], [/Windows/, 'Windows']) ||
        (/Macintosh/.test(u) ? (navigator.maxTouchPoints > 1 ? 'iPad' : 'Mac') : 'komputer'),
      peramban =
        cari(
          [/Edg/, 'Edge'],
          [/OPR|OPT/, 'Opera'],
          [/SamsungBrowser/, 'Samsung Internet'],
          [/Firefox|FxiOS/, 'Firefox'],
          [/Chrome|CriOS/, 'Chrome'],
          [/Safari/, 'Safari']
        ) || 'browser lain',
      grafis = { rendah: 'hemat baterai', sedang: 'sedang', tinggi: 'tinggi' }[G.namaMutu],
      isi = app ? [app.model, 'Android ' + app.android, 'aplikasi versi ' + app.versi] : [alat, peramban];
    isi.push(`layar ${innerWidth}x${innerHeight}`, 'grafis ' + grafis);
    if (J.lancar()) isi.push(`${J.lancar()} gambar per detik`);
    isi.push(selesai ? `tamat dalam ${menitMain()} menit` : 'belum tamat');
    return isi.join(', ');
  }
  // Tautannya diperbarui tiap kali panel dibuka.
  C.segarkanSaran = () => {
    const pesan = [
      'Halo, aku sudah mencoba demo Sipeng.',
      '',
      'Yang aku suka:',
      '',
      'Yang perlu diperbaiki:',
      '',
      'Masukan untuk versi lengkapnya:',
      '',
      `(Info perangkat, boleh dihapus: ${perangkat()})`
    ].join('\n');
    for (const a of document.querySelectorAll('[data-saran]'))
      a.href = `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(pesan)}`;
    const lokal = '0' + WHATSAPP.slice(2);
    for (const e of document.querySelectorAll('[data-nomor]')) e.textContent = lokal.replace(/(\d{4})(?=\d)/g, '$1-');
  };

  C.salinNomor = async b => {
    const ok = await S.hp.salin('0' + WHATSAPP.slice(2));
    b.textContent = ok ? 'Nomor disalin' : 'Tidak bisa disalin';
    S.jam.asli(() => (b.textContent = 'Salin nomor'), 2200);
  };

  // =====================================================================
  //  DITINGGAL: KEMBALI KE JUDUL
  // =====================================================================
  /* Dihitung hanya saat game menunggu pemain: sedang main, jeda, memilih jawaban,
     atau di layar penutup. Selama adegan berjalan, hitungannya berhenti.
     Simpanannya tidak dihapus, jadi pemain yang sama masih bisa melanjutkan. */
  let diam = 0;
  const papan = $('ditinggal'),
    tutupPapan = () => {
      if (papan.hidden) return;
      papan.hidePopover?.();
      papan.hidden = true;
    };
  const bangun = () => {
    diam = 0;
    tutupPapan();
  };
  const dengar = { passive: true, capture: true };
  for (const e of ['pointerdown', 'keydown', 'wheel', 'touchstart', 'touchmove']) addEventListener(e, bangun, dengar);
  // mouse yang cuma bergetar sedikit tidak dihitung
  addEventListener('pointermove', e => Math.abs(e.movementX) + Math.abs(e.movementY) > 2 && bangun(), dengar);
  C.detikDiam = () => {
    const menunggu =
      ['main', 'jeda', 'tamat'].includes(J.keadaan) ||
      !$('pilihan').hidden ||
      !$('canangan').hidden ||
      !$('lingkar').hidden;
    // di aplikasi, HP-nya milik sendiri: tidak perlu kembali ke judul
    if (!DITINGGAL || S.hp.aplikasi || S.hp.mengatur || document.hidden || !menunggu || J.M.x || J.M.y)
      return bangun();
    const sisa = DITINGGAL - ++diam;
    if (sisa <= 0) {
      bangun();
      return J.keJudul(true);
    }
    if (sisa > 10) return;
    papan.textContent = `Masih di sana? Kembali ke judul dalam ${sisa} detik.`;
    if (papan.hidden) {
      papan.hidden = false;
      papan.showPopover?.();
    }
  };
  setInterval(() => J && C.detikDiam(), 1000);
  C.mulaiHitung = () => (selesai = false);
})();
