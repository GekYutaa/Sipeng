/* =====================================================================
   SIPENG (versi demo) — aplikasi.js
   Kebiasaan di HP: jam yang bisa dihentikan saat jeda, getar, tombol
   yang bisa diatur, layar miring, dan hubungan dengan aplikasi Android.
   window.SipengHP hanya ada di dalam APK (lihat Utama.java).
   ===================================================================== */
'use strict';
(() => {
  const S = SIPENG,
    { jepit } = S,
    HP = window.SipengHP || null,
    $ = id => document.getElementById(id),
    akar = document.documentElement;
  const H = (S.hp = {
    aplikasi: !!HP,
    kidal: false,
    mengatur: false,
    // dibuka lagi oleh aplikasi karena memori HP habis: pakai grafis paling ringan
    ringan: /[?&]ringan/.test(location.search)
  });
  let J; // pegangan mesin, dari game.js

  // =====================================================================
  //  JAM YANG BISA DIHENTIKAN
  // =====================================================================
  /* Cerita memakai setTimeout di banyak tempat. Supaya menu jeda benar-benar
     menghentikan semuanya (adegan, subtitle, jadwal kejadian), penghitungnya
     dicatat di sini: dibekukan saat jeda, lalu diteruskan dari sisa waktunya. */
  {
    const pasang = window.setTimeout.bind(window),
      batal = window.clearTimeout.bind(window),
      antre = new Map();
    let nomor = 1e9,
      beku = false;
    const jalankan = (id, q) => {
      q.mulai = performance.now();
      q.h = pasang(() => {
        antre.delete(id);
        q.f(...q.isi);
      }, q.sisa);
    };
    window.setTimeout = (f, ms, ...isi) => {
      if (typeof f !== 'function') return pasang(f, ms);
      const id = ++nomor,
        q = { f, isi, sisa: Math.max(0, +ms || 0), mulai: 0, h: 0 };
      antre.set(id, q);
      if (!beku) jalankan(id, q);
      return id;
    };
    window.clearTimeout = id => {
      const q = antre.get(id);
      if (!q) return batal(id);
      batal(q.h);
      antre.delete(id);
    };
    S.jam = {
      asli: pasang, // tetap jalan walau dijeda, untuk tulisan di menu
      get beku() {
        return beku;
      },
      bekukan() {
        if (beku) return;
        beku = true;
        const t = performance.now();
        for (const q of antre.values()) {
          batal(q.h);
          q.sisa = Math.max(0, q.sisa - (t - q.mulai));
        }
      },
      cairkan() {
        if (!beku) return;
        beku = false;
        for (const [id, q] of antre) jalankan(id, q);
      }
    };
  }

  // =====================================================================
  //  GETAR
  // =====================================================================
  H.bisaGetar = HP
    ? !!HP.bisaGetar()
    : typeof navigator.vibrate === 'function' && matchMedia('(pointer: coarse)').matches;
  // pola: lamanya dalam milidetik, bergantian getar dan diam. kuat: 0 sampai 255 untuk tiap bagian.
  const getar = (pola, kuat, saatJeda) => {
    if (!H.bisaGetar || !J || !J.atur.getar || (S.jam.beku && !saatJeda)) return;
    pola = pola.map(Math.round);
    try {
      if (HP) HP.getar(pola.join(), kuat.map(k => jepit(Math.round(k), 0, 255)).join());
      else navigator.vibrate(pola);
    } catch {}
  };
  // Getar menempel pada bunyinya. Jantung makin keras dan rapat saat leak mendekat.
  const GETAR = {
    jantung: v => {
      const k = jepit((v - 0.35) / 0.6);
      return [
        [20 + 26 * k, 78, 14 + 18 * k],
        [80 + 175 * k, 0, 55 + 145 * k]
      ];
    },
    dentum: v => [[130], [255 * Math.min(1, v)]],
    jerit: () => [
      [60, 30, 420],
      [255, 0, 255]
    ],
    gong: v => [[260], [150 * Math.min(1, v)]]
  };
  H.sentuh = () => getar([12], [70]);
  H.contohGetar = () => getar(...GETAR.jantung(0.8), true);

  // =====================================================================
  //  TOMBOL YANG BISA DIATUR
  // =====================================================================
  /* letak[id] = [x, y, skala]. x dan y pecahan lebar dan tinggi layar, null kalau
     belum pernah digeser. Titiknya di tengah tombol, kecuali tombol aksi: lebarnya
     mengikuti tulisannya, jadi yang dicatat tepinya yang dekat ke pinggir layar. */
  const NAMA = {
      stik: 'Stik jalan',
      's-lari': 'Lari',
      's-senter': 'Senter',
      ajakan: 'Tombol aksi',
      't-buku': 'Buku',
      't-jeda': 'Jeda'
    },
    IKUT_KIDAL = ['stik', 's-lari', 's-senter', 'ajakan'];
  let susunan = { kidal: false, letak: {} };
  const sisi = x => (x < 0.4 ? 0 : x > 0.6 ? 1 : 0.5);
  function pasangkan(id) {
    const e = $(id),
      q = susunan.letak[id];
    e.style.cssText = '';
    if (!q) return;
    e.style.setProperty('--s', q[2]);
    if (q[0] === null) return;
    Object.assign(e.style, {
      left: (q[0] * 100).toFixed(2) + '%',
      top: (q[1] * 100).toFixed(2) + '%',
      right: 'auto',
      bottom: 'auto',
      transform: `translate(${id === 'ajakan' ? -sisi(q[0]) * 100 : -50}%, -50%)`
    });
  }
  H.pasangkan = pasangkan;
  H.skala = id => susunan.letak[id]?.[2] ?? 1;
  function pakaiSusunan() {
    H.kidal = susunan.kidal;
    document.body.classList.toggle('kidal', H.kidal);
    for (const id in NAMA) pasangkan(id);
  }
  const catat = () => J.simpan.tulis('tombol', susunan);

  const layar = $('aturtombol'),
    kabar = $('tombol-kabar'),
    geserUkuran = $('tombol-ukuran');
  let terpilih = null,
    seret = null,
    beres = null;
  const kotak = id => $(id).getBoundingClientRect();
  function pilihTombol(id) {
    terpilih = id;
    for (const k in NAMA) $(k).classList.toggle('terpilih', k === id);
    geserUkuran.value = H.skala(id);
    periksa();
  }
  // Menaruh titik tengah tombol, tanpa keluar layar.
  function taruh(id, cx, cy) {
    const L = innerWidth,
      T = innerHeight,
      { width: w, height: h } = kotak(id),
      tepi = 8 + (parseFloat(getComputedStyle(akar).getPropertyValue('--aman-x')) || 0);
    // stik tetap di belahan layarnya sendiri, karena belahan satunya untuk menoleh
    const [a, b] = id !== 'stik' ? [0, L] : H.kidal ? [L * 0.56, L] : [0, L * 0.44];
    cx = jepit(cx, a + tepi + w / 2, Math.max(a + tepi + w / 2, b - (id === 'stik' && !H.kidal ? 0 : tepi) - w / 2));
    cy = jepit(cy, 6 + h / 2, T - 6 - h / 2);
    if (id === 'ajakan') cx += (sisi(cx / L) - 0.5) * w;
    susunan.letak[id] = [+(cx / L).toFixed(4), +(cy / T).toFixed(4), H.skala(id)];
    pasangkan(id);
  }
  const tengah = id => {
    const k = kotak(id);
    return [k.x + k.width / 2, k.y + k.height / 2];
  };
  function periksa() {
    const n = Object.keys(NAMA),
      k = n.map(kotak);
    let a = null;
    for (const id of n) $(id).classList.remove('bertumpuk');
    for (let i = 0; i < n.length; i++)
      for (let j = i + 1; j < n.length; j++) {
        const p = k[i],
          q = k[j];
        if (p.left < q.right - 3 && q.left < p.right - 3 && p.top < q.bottom - 3 && q.top < p.bottom - 3) {
          $(n[i]).classList.add('bertumpuk');
          $(n[j]).classList.add('bertumpuk');
          a ||= [NAMA[n[i]], NAMA[n[j]]];
        }
      }
    kabar.textContent = a
      ? `${a[0]} dan ${a[1]} bertumpuk.`
      : terpilih
        ? NAMA[terpilih]
        : 'Geser tombol ke tempat yang nyaman.';
    geserUkuran.disabled = !terpilih;
  }
  layar.addEventListener('pointerdown', e => {
    if (seret || e.target.closest('.alat')) return;
    e.preventDefault();
    let b = null,
      s = 1e9;
    for (const id in NAMA) {
      const k = kotak(id);
      if (e.clientX < k.left - 12 || e.clientX > k.right + 12 || e.clientY < k.top - 12 || e.clientY > k.bottom + 12)
        continue;
      const [x, y] = tengah(id),
        d = Math.hypot(e.clientX - x, e.clientY - y);
      if (d < s) {
        s = d;
        b = id;
      }
    }
    if (!b) return;
    const [x, y] = tengah(b);
    seret = { id: b, jari: e.pointerId, dx: x - e.clientX, dy: y - e.clientY };
    layar.setPointerCapture?.(e.pointerId);
    layar.classList.add('menyeret');
    pilihTombol(b);
  });
  layar.addEventListener('pointermove', e => {
    if (e.pointerId !== seret?.jari) return;
    taruh(seret.id, e.clientX + seret.dx, e.clientY + seret.dy);
  });
  for (const v of ['pointerup', 'pointercancel', 'lostpointercapture'])
    layar.addEventListener(v, e => {
      if (e.pointerId !== seret?.jari) return;
      seret = null;
      layar.classList.remove('menyeret');
      periksa();
      catat();
    });
  geserUkuran.addEventListener('input', () => {
    if (!terpilih) return;
    const [x, y] = tengah(terpilih),
      q = susunan.letak[terpilih];
    susunan.letak[terpilih] = [q?.[0] ?? null, q?.[1] ?? null, +geserUkuran.value];
    pasangkan(terpilih);
    taruh(terpilih, x, y);
    periksa();
    catat();
  });
  $('tombol-kidal').addEventListener('change', e => {
    susunan.kidal = e.target.checked;
    for (const id of IKUT_KIDAL) {
      const q = susunan.letak[id];
      if (q && q[0] !== null) q[0] = +(1 - q[0]).toFixed(4);
    }
    pakaiSusunan();
    periksa();
    catat();
  });
  $('tombol-semula').addEventListener('click', () => {
    susunan = { kidal: false, letak: {} };
    $('tombol-kidal').checked = false;
    pakaiSusunan();
    pilihTombol(null);
    catat();
  });
  $('tombol-selesai').addEventListener('click', () => H.selesaiAtur());

  // Tombol aslinya yang ditampilkan, jadi yang digeser sama persis dengan yang dipakai main.
  H.aturTombol = selesai => {
    const b = document.body,
      dulu = ['hud', 'sentuh', 'ajakan'].map(id => [$(id), $(id).hidden]),
      kelas = ['film', 'canang'].filter(k => b.classList.contains(k)),
      kata = $('ajakan').lastElementChild,
      isi = kata.textContent;
    H.mengatur = true;
    for (const [e] of dulu) e.hidden = false;
    kata.textContent = 'Sembunyi';
    b.classList.remove(...kelas);
    b.classList.add('mengatur');
    layar.hidden = false;
    $('tombol-kidal').checked = susunan.kidal;
    pilihTombol(null);
    beres = () => {
      H.mengatur = false;
      seret = null;
      for (const [e, h] of dulu) e.hidden = h;
      kata.textContent = isi;
      pilihTombol(null);
      b.classList.add(...kelas);
      b.classList.remove('mengatur');
      layar.hidden = true;
      selesai();
    };
  };
  H.selesaiAtur = () => {
    const f = beres;
    beres = null;
    f?.();
  };

  // =====================================================================
  //  LAYAR MIRING
  // =====================================================================
  /* Di aplikasi, layarnya sudah dikunci miring. Di browser HP, game menunggu sampai
     HP-nya dimiringkan. Kalau layarnya tidak bisa berputar, gamenya yang diputar:
     halaman ini dibuka lagi di dalam bingkai yang direbahkan. */
  const tegak = matchMedia('(orientation: portrait)'),
    kasar = matchMedia('(pointer: coarse)'),
    masihTegak = () => !HP && kasar.matches && tegak.matches,
    papan = $('miringkan');
  let pernahMiring = false;
  const periksaMiring = () => {
    const y = masihTegak();
    if (!y) pernahMiring = true;
    papan.hidden = !y;
    $('putarkan').hidden = pernahMiring;
    if (y) J?.henti();
    else J?.lanjut();
  };
  H.tungguMiring = () =>
    new Promise(r => {
      periksaMiring();
      if (!masihTegak()) return r();
      const c = () => {
        if (masihTegak() || $('bingkai')) return;
        tegak.removeEventListener('change', c);
        r();
      };
      tegak.addEventListener('change', c);
    });
  tegak.addEventListener('change', periksaMiring);
  function rebahkan() {
    const f = document.createElement('iframe');
    f.id = 'bingkai';
    f.title = 'Sipeng';
    f.allow = 'autoplay; fullscreen';
    f.src = 'index.html?miring';
    const ukur = () => {
      const l = innerWidth,
        t = innerHeight,
        putar = l < t;
      Object.assign(f.style, {
        width: (putar ? t : l) + 'px',
        height: (putar ? l : t) + 'px',
        transform: putar ? 'rotate(90deg) translateY(-100%)' : 'none'
      });
    };
    ukur();
    addEventListener('resize', ukur);
    // Game di dalam bingkai mengabari kalau sudah terbuka. Ada peramban yang menolak bingkai:
    // kalau tidak ada kabar, kembali ke cara biasa.
    let jadi = false;
    const dengar = e => {
      if (e.source !== f.contentWindow || e.data !== 'sipeng-miring') return;
      jadi = true;
      f.focus();
    };
    addEventListener('message', dengar);
    f.addEventListener('load', () =>
      S.jam.asli(() => {
        removeEventListener('message', dengar);
        if (jadi) return;
        removeEventListener('resize', ukur);
        f.remove();
        $('putarkan').hidden = true;
        papan.querySelector('p').textContent = 'Nyalakan putar otomatis di HP-mu, lalu miringkan.';
      }, 900)
    );
    document.body.append(f);
  }
  if (/[?&]miring/.test(location.search) && parent !== window) parent.postMessage('sipeng-miring', '*');
  $('putarkan').addEventListener('click', async () => {
    try {
      await akar.requestFullscreen({ navigationUI: 'hide' });
      await screen.orientation.lock('landscape');
      await new Promise(r => S.jam.asli(r, 900)); // beri waktu layarnya berputar
    } catch {}
    if (masihTegak() && !$('bingkai')) rebahkan();
  });

  // =====================================================================
  //  APLIKASI ANDROID
  // =====================================================================
  H.info = () => {
    try {
      return HP ? JSON.parse(HP.info()) : null;
    } catch {
      return null;
    }
  };
  H.keluar = () => HP?.keluar();
  // Minta lagi hak bersuara, misalnya setelah telepon atau pemutar musik mengambilnya.
  H.fokus = () => HP?.fokus();
  H.salin = async teks => {
    if (HP) {
      HP.salin(teks);
      return true;
    }
    try {
      await navigator.clipboard.writeText(teks);
      return true;
    } catch {}
    const e = document.createElement('textarea');
    e.value = teks;
    e.style.cssText = 'position:fixed;opacity:0';
    (document.querySelector('dialog[open]') || document.body).append(e);
    e.select();
    let ok = false;
    try {
      ok = document.execCommand('copy');
    } catch {}
    e.remove();
    return ok;
  };
  // Dipanggil dari Utama.java.
  window.SipengKembali = () => J?.kembali() || 'keluar';
  window.SipengJeda = () => J?.henti();
  window.SipengLanjut = () => J?.lanjut();
  // Bagian layar yang tertutup kamera depan atau sudut bulat, dalam piksel CSS.
  window.SipengAman = (kiri, atas, kanan, bawah) => {
    akar.style.setProperty('--aman-x', Math.max(kiri, kanan) + 'px');
    akar.style.setProperty('--aman-atas', atas + 'px');
    akar.style.setProperty('--aman-bawah', bawah + 'px');
  };

  H.pasang = m => {
    J = m;
    const A = S.suara,
      bunyi = A.bunyi;
    A.bunyi = (n, o = {}) => {
      if (GETAR[n] && !o.di) {
        const g = GETAR[n](o.v ?? 1);
        o.tunda ? setTimeout(() => getar(...g), o.tunda * 1000) : getar(...g);
      }
      return bunyi(n, o);
    };
    const d = J.simpan.baca('tombol', null);
    if (d?.letak) susunan = { kidal: !!d.kidal, letak: d.letak };
    pakaiSusunan();
    document.body.classList.toggle('aplikasi', H.aplikasi);
    for (const e of document.querySelectorAll('[data-hanya]')) {
      const k = e.dataset.hanya;
      if (k === 'getar' && !H.bisaGetar) e.hidden = true;
    }
    // Aplikasinya diberi tahu dua hal. Stik sedang dipakai: usapan di pinggir layar milik game,
    // bukan gerakan kembali Android. Menu sedang terbuka: layar boleh padam sendiri.
    if (HP) {
      // tautan WhatsApp dibuka oleh aplikasinya, bukan di tab baru
      for (const e of document.querySelectorAll('[data-saran]')) e.removeAttribute('target');
      const s = $('sentuh'),
        b = document.body;
      let dulu = '';
      const lihat = () => {
        const menu = b.classList.contains('berpanel'),
          stik = !s.hidden && !menu;
        if (dulu === (dulu = stik + '|' + menu)) return;
        HP.keadaan(stik, menu);
      };
      new MutationObserver(lihat).observe(b, { attributes: true, attributeFilter: ['class'] });
      new MutationObserver(lihat).observe(s, { attributes: true, attributeFilter: ['hidden'] });
      lihat();
    }
  };
})();
