/* =====================================================================
   SIPENG (versi demo) — game.js
   Mesin permainan: memuat, judul, kendali, kamera, senter, HUD, panel,
   dan putaran utama. Ceritanya ada di pengerupukan.js, cerita.js,
   rumah.js, dan demo.js.
   ===================================================================== */
'use strict';
(() => {
  const S = SIPENG,
    T = S.tekstur,
    A = S.suara,
    P = S.TEMPAT,
    C = S.cerita,
    { jepit, campur, redam, redamSudut, selisihSudut, halus } = S,
    PI = Math.PI,
    V3 = THREE.Vector3;
  const $ = id => document.getElementById(id),
    tunggu = ms => new Promise(r => setTimeout(r, ms));
  const kurangGerak = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ---------- simpanan di browser (boleh gagal, game tetap jalan) ----------
  const simpan = {
    baca(k, d) {
      try {
        const v = localStorage.getItem('sipeng-demo.' + k);
        return v === null ? d : JSON.parse(v);
      } catch {
        return d;
      }
    },
    tulis(k, v) {
      try {
        localStorage.setItem('sipeng-demo.' + k, JSON.stringify(v));
      } catch {}
    },
    hapus(k) {
      try {
        localStorage.removeItem('sipeng-demo.' + k);
      } catch {}
    }
  };
  const atur = Object.assign({ terang: 1, volume: 0.8, peka: 1, grafis: null, getar: true }, simpan.baca('atur', {}));
  if (S.hp.ringan) {
    atur.grafis = 'rendah';
    simpan.tulis('atur', atur);
  }

  // ---------- keadaan ----------
  let jari = matchMedia('(pointer: coarse)').matches,
    keadaan = 'muat',
    lebar = 1,
    tinggi = 1,
    skala = 1,
    waktu = 0,
    dariHot = null;
  const G = {}; // semua benda 3D
  const W = {
    x: 0,
    y: 0,
    z: 0,
    yaw: 0,
    vx: 0,
    vz: 0,
    laju: 0,
    lari: false,
    tenaga: 1,
    habis: false,
    baterai: 1,
    senter: true,
    menit: 0,
    napas: 0
  }; // Wayan
  const K = { yaw: 0, pitch: -0.04, jarak: 2.5, sasar: new V3(), film: null }; // kamera
  const M = { x: 0, y: 0, lari: false, tombol: new Set() }; // masukan pemain

  // =====================================================================
  //  MEMUAT
  // =====================================================================
  const kain = $('muat-kain'),
    PETAK_KAIN = 18 * 4;
  for (let i = 0; i < PETAK_KAIN; i++) kain.append(document.createElement('i'));
  function maju(p, teks) {
    const n = Math.round(p * PETAK_KAIN);
    for (let i = 0; i < PETAK_KAIN; i++) {
      const x = i % 18,
        y = (i / 18) | 0;
      kain.children[i].className = i < n ? 'abc'[(x & 1) + (y & 1)] : '';
    }
    kain.setAttribute('aria-valuenow', Math.round(p * 100));
    if (teks !== undefined) $('muat-teks').textContent = teks;
  }
  // Kartu bacaan selama memuat. Yang belum pernah membaca menunggu ketukan, yang sudah boleh langsung lewat.
  const KARTU = [
    [
      'Peringatan',
      'Game ini mengandung horor ringan, suara mengagetkan, dan adegan dikejar. Pakai earphone, dan berhentilah kalau tidak nyaman.'
    ],
    ['Catatan', 'Cerita dan tokohnya fiksi. Dibuat dengan hormat pada Nyepi dan adat Bali.'],
    [
      'Malam Nyepi',
      'Semua lampu padam. Seorang anak belum pulang.',
      'Kamu Wayan, pecalang yang baru pertama kali ronda. Cari Ni Luh sebelum pagi. Dengarkan warga, dan jangan buru-buru menuduh.'
    ]
  ];
  const kartu = { k: -1, siap: false, selesai: null, t: 0 };
  function tampilKartu(k) {
    clearTimeout(kartu.t);
    kartu.k = k;
    const e = $('muat-kartu'),
      [judul, ...isi] = KARTU[k];
    e.classList.remove('ada');
    kartu.t = setTimeout(
      () => {
        e.textContent = '';
        const h = document.createElement('h2');
        h.textContent = judul;
        e.append(h);
        for (const t of isi) {
          const p = document.createElement('p');
          // kata ulang ("buru-buru") jangan terpotong di ujung baris
          for (const k of t.split(/(\S+-\S+)/)) {
            if (!k.includes('-')) p.append(k);
            else {
              const s = document.createElement('span');
              s.className = 'utuh';
              s.textContent = k;
              p.append(s);
            }
          }
          e.append(p);
        }
        e.classList.add('ada');
        // selama masih memuat, kartu berganti sendiri
        if (k < KARTU.length - 1)
          kartu.t = setTimeout(() => !kartu.siap && tampilKartu(k + 1), 2600 + isi.join(' ').length * 52);
        ajakLanjut();
      },
      k ? 380 : 0
    );
  }
  function ajakLanjut() {
    const b = $('muat-lanjut');
    b.classList.toggle('ada', kartu.siap);
    if (kartu.siap) b.textContent = jari ? 'Ketuk untuk lanjut' : 'Klik untuk lanjut';
  }
  function kartuMaju() {
    if (kartu.k < 0) return;
    if (kartu.k < KARTU.length - 1) return tampilKartu(kartu.k + 1);
    if (!kartu.siap) return;
    kartu.k = -1;
    simpan.tulis('kartu', 1);
    A.nyalakan();
    A.bukaPemutar();
    kartu.selesai?.();
  }
  $('muat').addEventListener('click', kartuMaju);
  addEventListener('keydown', e => {
    if (kartu.k >= 0 && (e.code === 'Space' || e.code === 'Enter') && !e.repeat) kartuMaju();
  });
  // Selesai saat semua kartu sudah dibaca (atau pernah dibaca sebelumnya).
  function tungguKartu() {
    kartu.siap = true;
    maju(1, '');
    $('muat').classList.add('siap');
    if (simpan.baca('kartu', 0) || dariHot) {
      clearTimeout(kartu.t);
      kartu.k = -1;
      return Promise.resolve();
    }
    ajakLanjut();
    return new Promise(r => (kartu.selesai = r));
  }
  const tutupMuat = () => {
    $('tirai').style.opacity = 0;
    document.body.classList.remove('muat');
  };
  function pilihMutu() {
    if (atur.grafis && S.MUTU[atur.grafis]) return atur.grafis;
    if (!jari) return 'tinggi';
    if (/iPhone|iPad|Macintosh/.test(navigator.userAgent)) return 'sedang';
    const inti = navigator.hardwareConcurrency || 4,
      ram = navigator.deviceMemory || 4;
    return inti <= 4 || ram <= 3 ? 'rendah' : 'sedang';
  }

  async function muat() {
    keadaan = 'muat';
    document.body.classList.add('muat');
    $('muat').classList.remove('siap');
    $('muat-galat').hidden = true;
    maju(0, 'Menggelapkan desa');
    if (G.gambar) {
      C.diamkanRumah();
      G.gambar.dispose();
      G.gambar.forceContextLoss?.();
      G.gambar.domElement.remove();
      for (const k in G) delete G[k];
    }
    await Promise.race([
      Promise.all([
        document.fonts?.load('600 20px Grenze'),
        document.fonts?.load('700 20px Grenze'),
        document.fonts?.load('20px "Grenze Gotisch"'),
        document.fonts?.load('20px "Aksara Bali"', 'ᬲ')
      ]).catch(() => {}),
      tunggu(2500)
    ]);
    const nama = (G.namaMutu = pilihMutu()),
      mutu = (G.mutu = S.MUTU[nama]);
    skala = 1;
    let g;
    try {
      g = G.gambar = new THREE.WebGLRenderer({
        antialias: false,
        powerPreference: 'high-performance',
        stencil: false
      });
    } catch {
      $('muat-teks').textContent = 'Game belum bisa dibuka di sini';
      const e = $('muat-galat');
      e.hidden = false;
      e.textContent =
        'Browser ini tidak mendukung gambar 3D (WebGL 2). Coba buka lewat Chrome atau Safari versi terbaru.';
      return;
    }
    g.domElement.addEventListener('webglcontextlost', e => {
      e.preventDefault();
      if (keadaan !== 'muat' && g === G.gambar) pulihkan();
    });
    $('panggung').append(g.domElement);
    g.shadowMap.enabled = mutu.bayangan > 0;
    g.shadowMap.type = THREE.PCFShadowMap;
    const ad = (G.adegan = new THREE.Scene()),
      kam = (G.kam = new THREE.PerspectiveCamera(58, 1, 0.08, 180));
    ad.fog = new THREE.FogExp2(new THREE.Color(0.0056, 0.0104, 0.0178), 0.0085);

    // daftar pekerjaan, dikerjakan sedikit-sedikit supaya layar tidak membeku
    const kerja = [];
    const tahap = (teks, ...f) => f.forEach(x => kerja.push([teks, x]));
    tahap('Menggelapkan desa', ...T.langkah(mutu.tekstur));
    tahap('Menyalakan bintang', () => {
      G.langit = S.buatLangit(g, mutu);
      G.suasana = 'malam';
      ad.add(G.langit.kubah, G.langit.bintang);
    });
    tahap('Menyusun bata dan alang-alang', () => {
      G.bahan = S.buatBahan(mutu, mutu.env ? G.langit.env : null);
    });
    tahap('Memanggil jangkrik', ...(A.mentah.gong ? [] : A.langkah()));
    tahap('Membangunkan Wayan', () => {
      G.wayan = new S.Wayan(G.bahan, mutu);
      ad.add(G.wayan.grup);
      G.wayan.saatInjak = saatInjak;
    });
    tahap('Memarkir ogoh-ogoh', () => {
      const o = (G.ogoh = S.buatOgoh(G.bahan, mutu));
      o.position.set(P.ogoh.x, 0, P.ogoh.z);
      o.rotation.y = 1.42;
      ad.add(o);
    });
    const jumlah = kerja.length + 62;
    let n = 0,
      t0 = performance.now();
    const jeda = async teks => {
      if (performance.now() - t0 > 24) {
        maju(Math.min(0.97, n / jumlah), teks);
        await tunggu(0);
        t0 = performance.now();
      }
    };
    for (const [teks, f] of kerja) {
      f();
      n++;
      await jeda(teks);
    }
    const it = S.susunDesa(ad, G.bahan, mutu);
    let r;
    while (!(r = it.next()).done) {
      n++;
      await jeda('Menyusun bata dan alang-alang');
    }
    G.desa = r.value;
    const o = P.ogoh;
    G.desa.halangan.push({
      x0: o.x - 2.3,
      x1: o.x + 2.3,
      z0: o.z - 2.3,
      z1: o.z + 2.3,
      y0: 0,
      y1: 3.8,
      kamera: true,
      lantai: 'kayu'
    });
    pasangCahaya(ad, mutu);
    pasangEfek(ad, mutu);
    C.lupakan();
    C.lupakanRumah();
    C.lupakanAkhir();
    const ct = C.siapkan(ad, mutu);
    while (!ct.next().done) {
      n++;
      await jeda('Membangunkan warga');
    }
    G.layar = new S.Layar(g, mutu);
    G.layar.akhir.uniforms.bintik.value = kurangGerak ? 0.012 : 0.034;
    ukurLayar();
    suasana('malam');
    maju(0.98, 'Sebentar lagi');
    await tunggu(0);
    // panaskan: unggah semua bentuk dan rakit shader sekarang, supaya tidak tersendat saat main
    taruhWayan(P.mulai.x, P.mulai.z, 0);
    K.film = null;
    aturKamera(0.016, true);
    G.leak.grup.visible = true;
    for (const k in G.orang) G.orang[k].grup.visible = true;
    for (const q of C.canang) q.visible = true;
    try {
      await g.compileAsync(ad, kam);
    } catch {}
    const c = [];
    ad.traverse(x => {
      if (x.isMesh && x.frustumCulled) {
        x.frustumCulled = false;
        c.push(x);
      }
    });
    perbaruiSenter(0.016);
    G.layar.lukis(ad, kam);
    c.forEach(x => (x.frustumCulled = true));
    G.leak.grup.visible = false;
    C.segarkan();
    maju(1);
    await tunggu(60);
  }

  // =====================================================================
  //  CAHAYA DAN EFEK
  // =====================================================================
  function pasangCahaya(ad, mutu) {
    G.kubahCahaya = new THREE.HemisphereLight(
      new THREE.Color(0.3, 0.47, 0.78),
      new THREE.Color(0.1, 0.12, 0.13),
      0.15
    );
    ad.add(G.kubahCahaya);
    const b = (G.arahCahaya = new THREE.DirectionalLight(new THREE.Color(0.55, 0.7, 1), 0.095));
    b.position.set(-0.5, 1, 0.35);
    ad.add(b);
    const s = (G.senter = new THREE.SpotLight(new THREE.Color(1, 0.83, 0.6), 0, 44, 0.47, 0.35, 1.32));
    s.castShadow = mutu.bayangan > 0;
    s.map = T.sinar;
    if (s.castShadow) {
      s.shadow.mapSize.set(mutu.bayangan, mutu.bayangan);
      s.shadow.bias = -0.0007;
      s.shadow.normalBias = 0.02;
      s.shadow.camera.near = 0.22;
      s.shadow.radius = 2.2;
    }
    ad.add(s, s.target);
    G.pantul = new THREE.PointLight(new THREE.Color(1, 0.74, 0.46), 0, 9, 1.5);
    // dua lampu untuk sumber cahaya warga; siapa yang memakainya diatur cerita.js
    G.lampu = [0, 1].map(() => new THREE.PointLight(new THREE.Color(1, 0.52, 0.18), 0, 24, 1.6));
    ad.add(G.pantul, ...G.lampu);
    G.warnaNyala = G.bahan.nyala.color.clone();
    // gambar putih polos: dipakai saat lampu sorot berperan sebagai matahari
    const px = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1);
    px.colorSpace = THREE.SRGBColorSpace;
    px.needsUpdate = true;
    G.putih = px;
  }
  // Senja, malam, atau pagi: langit, kabut, dan cahaya diganti sekaligus.
  function suasana(nama) {
    const s = S.SUASANA[nama];
    if (G.suasana !== nama) G.langit.ganti(s);
    G.suasana = nama;
    G.mood = s;
    G.adegan.fog.color.setRGB(...s.kabut);
    G.adegan.fog.density = kabutKini = kabutTuju = s.rapat;
    S.global.embun.value.set(...s.embun);
    const [r, g, b, r2, g2, b2, k] = s.kubah;
    G.kubahCahaya.color.setRGB(r, g, b);
    G.kubahCahaya.groundColor.setRGB(r2, g2, b2);
    G.kubahCahaya.intensity = k;
    const [x, y, z, q, ax, ay, az] = s.arah;
    G.arahCahaya.color.setRGB(x, y, z);
    G.arahCahaya.intensity = q;
    G.arahCahaya.position.set(ax, ay, az);
    const u = G.layar.akhir.uniforms;
    u.biru.value = s.biru;
    u.vinyet.value = s.vinyet;
    G.kunang.visible = s.kunang > 0;
    // pagi: genangannya mengering, supaya pantulan matahari tidak menyilaukan
    if (G.bahan.jalan.roughness) G.bahan.jalan.roughness = nama === 'pagi' ? 2.3 : 1;
    kaliPajanan = 1;
    pajanan = s.pajanan;
  }
  let kabutKini = 0.0085,
    kabutTuju = 0.0085,
    lajuKabut = 1,
    kaliPajanan = 1;
  // Kabut menebal atau menipis pelan-pelan. 0 = kembali seperti semula.
  const kabut = (v, laju = 0.8) => {
    kabutTuju = v || G.mood.rapat;
    lajuKabut = laju;
  };

  // Kunang-kunang mengikuti letak semak yang rimbun malam ini.
  function susunKunang() {
    if (!G.kunang) return;
    const D = [],
      F = [],
      r = S.acak(31);
    for (const [x, y, z, n] of [...G.desa.titikKunang, ...P.semak.filter(s => s.aman).map(s => [s.x, 1.1, s.z, 7])])
      for (let i = 0; i < n; i++) {
        const a = r() * 6.28,
          d = 0.5 + r() * (n > 9 ? 5 : 1.1);
        D.push(x + Math.cos(a) * d, y + (r() - 0.3) * 1.1, z + Math.sin(a) * d);
        F.push(r() * 6.28, 0.5 + r());
      }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(D, 3));
    g.setAttribute('acak', new THREE.Float32BufferAttribute(F, 2));
    G.kunang.geometry.dispose();
    G.kunang.geometry = g;
  }

  function pasangEfek(ad, mutu) {
    const wk = S.global.waktu;
    // kunang-kunang: penanda semak yang aman
    {
      G.kunang = new THREE.Points(
        new THREE.BufferGeometry(),
        new THREE.ShaderMaterial({
          transparent: true,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
          uniforms: { waktu: wk, skala: { value: 1 } },
          vertexShader: `attribute vec2 acak; uniform float waktu, skala; varying float k; void main() { float t = waktu * acak.y * .5 + acak.x; vec3 p = position + vec3( sin( t * 1.3 + acak.x ) + sin( t * .41 ), sin( t * 1.7 ) * .4, cos( t * 1.1 ) + cos( t * .53 + acak.x ) ) * .42; vec4 v = viewMatrix * vec4( p, 1. ); k = pow( max( 0., sin( waktu * ( 1.1 + acak.y * .6 ) + acak.x * 7. ) ), 3. ) * exp( v.z * .035 ) * smoothstep( .7, 3.2, - v.z ) * mix( .3, 1., smoothstep( 2., 9., - v.z ) ); gl_Position = projectionMatrix * v; gl_PointSize = clamp( skala * 62. / - v.z, 1.5, 34. ); }`,
          fragmentShader:
            'varying float k; void main() { float q = length( gl_PointCoord - .5 ) * 2.; float t = max( 0., 1. - q ); gl_FragColor = vec4( vec3( .42, .56, .07 ) * ( pow( t, 7. ) * 3.4 + t * t * .11 ) * k, 1. ); }'
        })
      );
      G.kunang.frustumCulled = false;
      ad.add(G.kunang);
    }
    // debu dan embun yang tampak saat kena sinar senter
    {
      const n = mutu.normal ? 420 : 170,
        r = S.acak(5),
        D = [];
      for (let i = 0; i < n * 3; i++) D.push(r());
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(D, 3));
      G.debu = new THREE.Points(
        g,
        new THREE.ShaderMaterial({
          transparent: true,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
          uniforms: {
            waktu: wk,
            skala: { value: 1 },
            asal: { value: new V3() },
            arah: { value: new V3() },
            kuat: { value: 0 }
          },
          vertexShader: `uniform float waktu, skala, kuat; uniform vec3 asal, arah; varying float k; void main() { vec3 L = vec3( 9., 5., 9. ), p = position * L + vec3( sin( waktu * .13 + position.y * 40. ) * .5 + waktu * .07, sin( waktu * .2 + position.x * 30. ) * .3 - waktu * .035, waktu * .05 ); p = mod( p - cameraPosition, L ) - L * .5 + cameraPosition; vec3 d = p - asal; float r = length( d ); k = smoothstep( .885, .965, dot( d / r, arah ) ) * kuat / ( .5 + r * r * .22 ); vec4 v = viewMatrix * vec4( p, 1. ); k *= smoothstep( .5, 1.4, - v.z ); gl_Position = projectionMatrix * v; gl_PointSize = clamp( skala * ( 5. + position.x * 6. ) / - v.z, 1., 9. ); }`,
          fragmentShader:
            'varying float k; void main() { float q = length( gl_PointCoord - .5 ) * 2.; gl_FragColor = vec4( vec3( 1., .84, .62 ) * max( 0., 1. - q ) * k * .085, 1. ); }'
        })
      );
      G.debu.frustumCulled = false;
      ad.add(G.debu);
    }
    // berkas sinar senter di udara berkabut
    if (mutu.kabut) {
      G.sinar = new THREE.Mesh(
        new THREE.PlaneGeometry(2, 2),
        new THREE.ShaderMaterial({
          defines: { LANGKAH: mutu.sampel > 2 ? 9 : 5 },
          transparent: true,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
          uniforms: {
            waktu: wk,
            asal: { value: new V3() },
            arah: { value: new V3() },
            kuat: { value: 0 },
            jauh: { value: 1 },
            invP: { value: new THREE.Matrix4() }
          },
          vertexShader:
            'uniform float jauh; varying vec3 r; uniform mat4 invP; void main() { vec4 v = invP * vec4( position.xy, .5, 1. ); r = v.xyz / - v.z * 1.; vec4 c = projectionMatrix * vec4( r * jauh, 1. ); gl_Position = vec4( position.xy * c.w, c.z, c.w ); }',
          fragmentShader: `varying vec3 r; uniform vec3 asal, arah; uniform float kuat, jauh, waktu; float h( vec2 p ) { vec3 q = fract( vec3( p.xyx ) * .1031 ); q += dot( q, q.yzx + 33.33 ); return fract( ( q.x + q.y ) * q.z ); } void main() { float s = 0., dt = 8. / float( LANGKAH ), a = h( gl_FragCoord.xy + fract( waktu ) * 61. ); for ( int i = 0; i < LANGKAH; i ++ ) { float t = jauh + dt * pow( ( float( i ) + a ) / float( LANGKAH ), 1.7 ) * float( LANGKAH ), w = 1.7 * pow( ( float( i ) + a ) / float( LANGKAH ) + .02, .7 ); vec3 d = r * t - asal; float q = length( d ), c = dot( d / q, arah ); s += smoothstep( .88, .985, c ) / ( .55 + q * q * .8 ) * w * dt; } gl_FragColor = vec4( vec3( 1., .82, .58 ) * s * kuat, 1. ); }`
        })
      );
      G.sinar.frustumCulled = false;
      G.sinar.renderOrder = 5;
      ad.add(G.sinar);
    }
    // gumpalan embun rendah
    G.embun = [];
    const re = S.acak(88),
      gE = new THREE.PlaneGeometry(1, 1);
    for (let i = 0; i < mutu.kabut; i++) {
      const m = new THREE.Mesh(
        gE,
        new THREE.ShaderMaterial({
          transparent: true,
          depthWrite: false,
          uniforms: {
            t: { value: T.kabut },
            kuat: { value: 0 },
            luas: { value: 9 + re() * 8 },
            putar: { value: re() * 6.28 },
            warna: S.global.embun
          },
          vertexShader:
            'uniform float luas, putar; varying vec2 u; varying float ty, jz; void main() { vec4 c = modelMatrix * vec4( 0., 0., 0., 1. ); vec3 kn = vec3( viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0] ); vec3 p = c.xyz + kn * position.x * luas + vec3( 0., 1., 0. ) * position.y * luas * .62; ty = p.y; float a = cos( putar ), b = sin( putar ); u = mat2( a, b, -b, a ) * position.xy + .5; vec4 v = viewMatrix * vec4( p, 1. ); jz = - v.z; gl_Position = projectionMatrix * v; }',
          fragmentShader:
            'uniform sampler2D t; uniform float kuat; uniform vec3 warna; varying vec2 u; varying float ty, jz; void main() { float q = length( u - .5 ) * 2.; float a = texture2D( t, u ).a * kuat * smoothstep( 0., 1.7, ty ) * smoothstep( 2.5, 9., jz ) * smoothstep( 1., .7, q ); gl_FragColor = vec4( warna, a ); }'
        })
      );
      m.frustumCulled = false;
      m.renderOrder = 4;
      m.userData = { a: re() * 6.28, d: 9 + re() * 22, v: 0.3 + re() * 0.5, t: 0.5 + re() * 0.9 };
      ad.add(m);
      G.embun.push(m);
    }
    // sandal kecil dekat ogoh-ogoh: tanda pertama dari Luh
    {
      const b = new S.Adonan();
      Object.assign(b.ukuranUV, { kain: 1 });
      for (const [x, z, a] of [
        [0, 0, 0.4],
        [0.17, 0.1, -0.9]
      ]) {
        b.dorong(P.ogoh.x - 2.75 + x, 0.012, P.ogoh.z - 0.9 + z, a);
        b.kotak('kain', 0, 0, 0, 0.062, 0.014, 0.16, { t: 0.012, w: [0.95, 0.42, 0.5] });
        b.pipa(
          'kain',
          [
            [-0.026, 0.012, -0.01],
            [0, 0.035, -0.035],
            [0.026, 0.012, -0.01]
          ],
          0.005,
          5,
          { a: 1.1, b: 1.1 }
        );
        b.tarik();
      }
      b.selesai(ad, G.bahan);
    }
  }

  // =====================================================================
  //  TABRAKAN
  // =====================================================================
  const NAIK = 0.34; // tinggi anak tangga yang bisa dinaiki
  function lantai(x, z, y) {
    let t = 0,
      j = 'tanah';
    for (const h of G.desa.halangan)
      if (x > h.x0 - 0.04 && x < h.x1 + 0.04 && z > h.z0 - 0.04 && z < h.z1 + 0.04 && h.y1 <= y + NAIK && h.y1 > t) {
        t = h.y1;
        j = h.lantai;
      }
    return [t, j];
  }
  function dorongKeluar(x, z, y, r) {
    for (let u = 0; u < 3; u++) {
      let kena = false;
      for (const h of G.desa.halangan) {
        if (h.y1 <= y + NAIK || h.y0 >= y + 1.65) continue;
        const cx = jepit(x, h.x0, h.x1),
          cz = jepit(z, h.z0, h.z1),
          dx = x - cx,
          dz = z - cz,
          d = dx * dx + dz * dz;
        if (d >= r * r) continue;
        kena = true;
        if (d > 1e-8) {
          const q = Math.sqrt(d);
          x = cx + (dx / q) * r;
          z = cz + (dz / q) * r;
        } else {
          const a = x - h.x0,
            b = h.x1 - x,
            c = z - h.z0,
            e = h.z1 - z,
            m = Math.min(a, b, c, e);
          if (m === a) x = h.x0 - r;
          else if (m === b) x = h.x1 + r;
          else if (m === c) z = h.z0 - r;
          else z = h.z1 + r;
        }
      }
      for (const h of G.desa.bulat) {
        if (h.y1 <= y + NAIK || h.y0 > y + 1.6) continue;
        const dx = x - h.x,
          dz = z - h.z,
          s = r + h.r,
          d = dx * dx + dz * dz;
        if (d >= s * s) continue;
        kena = true;
        const q = Math.sqrt(d) || 1e-4;
        x = h.x + (dx / q) * s;
        z = h.z + (dz / q) * s;
      }
      if (!kena) break;
    }
    return [jepit(x, P.batas.x0, P.batas.x1), jepit(z, P.batas.z0, P.batas.z1)];
  }
  // Tarik garis lurus: seberapa jauh sampai kena sesuatu?
  function sorot(ox, oy, oz, dx, dy, dz, maks, kameraSaja) {
    let t = maks;
    if (dy < -1e-4) t = Math.min(t, -oy / dy);
    const ix = 1 / (dx || 1e-9),
      iy = 1 / (dy || 1e-9),
      iz = 1 / (dz || 1e-9);
    for (const h of G.desa.halangan) {
      if (kameraSaja && !h.kamera) continue;
      let a = (h.x0 - ox) * ix,
        b = (h.x1 - ox) * ix,
        lo = Math.min(a, b),
        hi = Math.max(a, b);
      a = (h.y0 - oy) * iy;
      b = (h.y1 - oy) * iy;
      lo = Math.max(lo, Math.min(a, b));
      hi = Math.min(hi, Math.max(a, b));
      a = (h.z0 - oz) * iz;
      b = (h.z1 - oz) * iz;
      lo = Math.max(lo, Math.min(a, b));
      hi = Math.min(hi, Math.max(a, b));
      if (hi >= Math.max(lo, 0) && lo < t) t = Math.max(0, lo);
    }
    return t;
  }

  // =====================================================================
  //  WAYAN, KAMERA, SENTER
  // =====================================================================
  function taruhWayan(x, z, yaw, y = 0) {
    Object.assign(W, { x, z, yaw, vx: 0, vz: 0 });
    W.y = lantai(x, z, y)[0];
    K.yaw = yaw;
    K.pitch = -0.04;
  }
  function gerak(dt) {
    if (C.diSemak(dt, Math.hypot(M.x, M.y))) return;
    const besar = Math.min(1, Math.hypot(M.x, M.y)),
      mau = M.lari && besar > 0.4 && M.y > 0.15,
      B = C.data.bantu;
    if (W.tenaga <= 0) W.habis = true;
    if (W.habis && W.tenaga > 0.3) W.habis = false;
    const lari = mau && !W.habis;
    W.tenaga = jepit(W.tenaga + (lari ? -dt / (B.napas ? 13.5 : 9) : dt / (besar > 0.1 ? 16 : 10)));
    const v = besar * (lari ? 4.6 : 2.3) * (M.y < -0.3 ? 0.7 : 1),
      cy = Math.cos(K.yaw),
      sy = Math.sin(K.yaw),
      n = besar > 0.02 ? 1 / Math.hypot(M.x, M.y) : 0,
      tx = (cy * M.x - sy * M.y) * n * v,
      tz = (-sy * M.x - cy * M.y) * n * v;
    W.vx = redam(W.vx, tx, 11, dt);
    W.vz = redam(W.vz, tz, 11, dt);
    const lx = W.x,
      lz = W.z;
    [W.x, W.z] = dorongKeluar(W.x + W.vx * dt, W.z + W.vz * dt, W.y, 0.27);
    const [t, jenis] = lantai(W.x, W.z, W.y);
    W.y = redam(W.y, t, t > W.y ? 15 : 11, dt);
    W.pijak =
      t > 0.05 ? jenis : diJalan(W.x, W.z) ? 'batu' : G.desa.bobotRumput(W.x, W.z) > 0.58 ? 'rumput' : 'tanah';
    const nyata = Math.hypot(W.x - lx, W.z - lz) / Math.max(dt, 1e-4);
    W.laju = Math.min(Math.hypot(W.vx, W.vz), nyata + 0.15);
    W.lari = lari;
    if (nyata < 0.3) {
      W.vx *= 0.6;
      W.vz *= 0.6;
    }
    W.yaw = redamSudut(W.yaw, K.yaw, 13, dt);
    if (W.tenaga < 0.28 && (W.napas -= dt) < 0) {
      W.napas = 1.35;
      A.bunyi('napas', { v: 0.5 });
    }
  }
  const diJalan = (x, z) => S.DENAH.jalan.some(j => x > j[0] && x < j[2] && z > j[1] && z < j[3]);
  function saatInjak(lari) {
    if (keadaan === 'main' && !C.sembunyiKini) A.langkahKaki(W.pijak || 'tanah', lari);
  }

  const _p = new V3(),
    _d = new V3(),
    _h = new V3(),
    _t = new V3();
  let getaran = 0;
  const getar = v => (getaran = Math.max(getaran, v));
  function aturKamera(dt, langsung) {
    const kam = G.kam,
      potret = lebar < tinggi * 0.9;
    let fov = potret ? 66 : 57;
    if (K.film) {
      K.film(kam, dt);
      fov = K.film.fov || fov;
      if (K.film.langsung && K.filmLalu !== K.film) langsung = true;
      K.filmLalu = K.film;
    } else if (C.sembunyiKini) {
      // mengintip dari dalam semak
      const cp = Math.cos(K.pitch),
        x = W.x - Math.sin(K.yaw) * 0.82,
        z = W.z - Math.cos(K.yaw) * 0.82;
      _d.set(-Math.sin(K.yaw) * cp, Math.sin(K.pitch), -Math.cos(K.yaw) * cp);
      const q = 1 - Math.exp(-6 * dt);
      kam.position.x += (x - kam.position.x) * q;
      kam.position.y += (W.y + 0.98 + Math.sin(waktu * 1.7) * 0.006 - kam.position.y) * q;
      kam.position.z += (z - kam.position.z) * q;
      kam.rotation.set(K.pitch, K.yaw, 0, 'YXZ');
      G.wayan.grup.visible = false;
      K.jarak = 0.4;
      fov += 6;
    } else {
      const cy = Math.cos(K.yaw),
        sy = Math.sin(K.yaw),
        cp = Math.cos(K.pitch),
        sp = Math.sin(K.pitch),
        th = 1.58 + Math.max(0, -K.pitch) * 0.12,
        x = W.x,
        y = W.y + th,
        z = W.z;
      let bh = potret ? 0.46 : 0.64;
      bh = Math.min(bh, sorot(x, y, z, cy, 0, -sy, bh + 0.22, true) - 0.2);
      const px = x + cy * bh,
        pz = z - sy * bh;
      _d.set(-sy * cp, sp, -cy * cp);
      const jr = (potret ? 3.05 : 2.35) * (W.lari ? 1.1 : 1),
        kena = sorot(px, y, pz, -_d.x, -_d.y + 0.04, -_d.z, jr + 0.3, true) - 0.24,
        mau = Math.max(0.12, Math.min(jr, kena));
      K.jarak = langsung || mau < K.jarak ? campur(K.jarak, mau, langsung ? 1 : 0.55) : redam(K.jarak, mau, 3.2, dt);
      kam.position.set(px - _d.x * K.jarak, Math.max(W.y + 0.24, y - _d.y * K.jarak + 0.06), pz - _d.z * K.jarak);
      const goy = kurangGerak ? 0 : W.laju * 0.0042;
      const fase = G.wayan.fase;
      kam.position.y += Math.sin(fase * 2) * goy;
      kam.position.x += cy * Math.sin(fase) * goy * 0.7;
      kam.rotation.set(K.pitch, K.yaw, Math.sin(fase) * goy * 0.1, 'YXZ');
      G.wayan.grup.visible = K.jarak > 0.62;
      if (W.lari) fov += 4;
    }
    if (!K.film) K.filmLalu = null;
    if (getaran > 0.001 && !kurangGerak) {
      const g = getaran * 0.022;
      kam.position.x += Math.sin(waktu * 47) * g;
      kam.position.y += Math.sin(waktu * 59 + 1) * g;
      kam.rotation.z += Math.sin(waktu * 41 + 2) * g * 0.5;
    }
    getaran = redam(getaran, 0, 5, dt);
    kam.fov = langsung ? fov : redam(kam.fov, fov, 5, dt);
    kam.aspect = lebar / tinggi;
    kam.updateProjectionMatrix();
    kam.updateMatrixWorld();
    if (!K.film) {
      _d.set(0, 0, -1).applyQuaternion(kam.quaternion);
      const aw = K.jarak + 0.5;
      const j = Math.min(
        26,
        aw +
          sorot(
            kam.position.x + _d.x * aw,
            kam.position.y + _d.y * aw,
            kam.position.z + _d.z * aw,
            _d.x,
            _d.y,
            _d.z,
            30
          )
      );
      K.sasar.copy(kam.position).addScaledVector(_d, Math.max(j, 3));
    }
  }

  let kedip = 1;
  const arahSenter = new V3(0, 0, -1),
    asalSenter = new V3();
  // Dalam adegan film, lampu sorot berganti peran: jadi matahari, cahaya jendela, atau obor.
  function cahayaFilm() {
    const q = G.kunciCahaya,
      s = G.senter;
    if (!q) {
      if (s.map !== T.sinar) {
        s.map = T.sinar;
        s.angle = 0.47;
        s.penumbra = 0.35;
        s.distance = 44;
        s.color.setRGB(1, 0.83, 0.6);
        s.shadow.camera.near = 0.22;
        s.shadow.bias = -0.0007;
        s.shadow.normalBias = 0.02;
      }
      return false;
    }
    _d.copy(q.arah).normalize();
    s.map = G.putih;
    s.position.copy(q.ke).addScaledVector(_d, q.jauh);
    s.target.position.copy(q.ke);
    s.target.updateMatrixWorld();
    s.angle = q.sudut;
    s.penumbra = 1;
    s.distance = 0;
    s.color.setRGB(...q.warna);
    s.intensity =
      q.kuat * Math.pow(q.jauh, 1.32) * (q.kedip ? 1 + q.kedip * Math.sin(waktu * 9 + Math.sin(waktu * 5.3) * 2) : 1);
    s.shadow.camera.near = q.near || q.jauh * 0.6;
    s.shadow.bias = -0.0016;
    s.shadow.normalBias = 0.012;
    s.shadow.autoUpdate = true;
    G.wayan.sorot = 0;
    G.pantul.intensity = 0;
    G.debu.material.uniforms.kuat.value = 0;
    if (G.sinar) G.sinar.visible = false;
    return true;
  }
  function perbaruiSenter(dt) {
    if (cahayaFilm()) return;
    const s = G.senter,
      w = G.wayan;
    if (keadaan === 'main') {
      const boros = C.aturan.senter * (C.data.bantu.senter ? 0.6 : 1);
      W.baterai = jepit(W.baterai + (W.senter ? (-dt / 210) * boros : dt / 75));
      if (W.senter && W.baterai <= 0) {
        gantiSenter(false);
        teks('', 'Baterai senter habis. Tunggu terisi sebentar.', 3.4);
      }
    }
    if (W.baterai < 0.16 && W.senter) {
      if (Math.random() < dt * 5) kedip = Math.random() * 0.5;
    }
    kedip = redam(kedip, 1, 9, dt);
    const tuju = W.senter ? kedip : 0;
    G.kuatSenter = redam(G.kuatSenter ?? 0, tuju, 26, dt);
    const k = G.kuatSenter;
    w.sorot = k;
    w.moncong.getWorldPosition(asalSenter);
    const cx = W.x,
      cy = W.y + 1.12,
      cz = W.z;
    _d.set(asalSenter.x - cx, asalSenter.y - cy, asalSenter.z - cz);
    const jm = _d.length();
    _d.divideScalar(jm || 1);
    const h = sorot(cx, cy, cz, _d.x, _d.y, _d.z, jm + 0.1);
    if (h < jm + 0.06) asalSenter.set(cx, cy, cz).addScaledVector(_d, Math.max(0, h - 0.1));
    if (K.arahFilm) _h.copy(K.arahFilm);
    else _h.copy(K.sasar).sub(asalSenter).normalize();
    arahSenter.lerp(_h, 1 - Math.exp(-15 * dt)).normalize();
    s.position.copy(asalSenter);
    s.target.position.copy(asalSenter).addScaledVector(arahSenter, 10);
    s.target.updateMatrixWorld();
    s.shadow.autoUpdate = k > 0.004;
    // cahaya pantulan: dinding yang tersorot ikut menerangi sekitarnya
    const kena = (a, b) => {
        _t.copy(arahSenter);
        _t.x += Math.cos(W.yaw) * a;
        _t.z -= Math.sin(W.yaw) * a;
        _t.y += b;
        _t.normalize();
        return sorot(asalSenter.x, asalSenter.y, asalSenter.z, _t.x, _t.y, _t.z, 16);
      },
      jr = kena(0, 0);
    // senter yang mengenai dinding dekat diredupkan, seperti mata yang menyesuaikan diri
    const dk = jr * 0.55 + Math.min(jr, kena(0.17, 0), kena(-0.17, 0), kena(0, 0.16), kena(0, -0.1)) * 0.45;
    G.jauhSenter = redam(G.jauhSenter ?? 8, dk, 7, dt);
    s.intensity = k * jepit(4.4 * Math.pow(G.jauhSenter, 1.32), 3, 62);
    G.pantul.position.copy(asalSenter).addScaledVector(arahSenter, Math.max(0.15, jr - Math.min(0.95, jr * 0.5)));
    G.pantul.position.y = Math.max(0.35, G.pantul.position.y);
    G.pantul.intensity = ((k * 1.05) / (1 + jr * jr * 0.05)) * jepit(jr * 0.3, 0.12, 1);
    if (C.isi) {
      // percakapan: cahaya pantul lembut supaya muka terbaca
      if (K.isiDi) G.pantul.position.copy(K.isiDi);
      else {
        G.pantul.position.set(
          W.x - Math.sin(W.yaw) * 0.62 + Math.cos(W.yaw) * 0.34,
          W.y + 0.78,
          W.z - Math.cos(W.yaw) * 0.62 - Math.sin(W.yaw) * 0.34
        );
      }
      G.pantul.intensity = 0.52 * C.isi;
    }
    const u = G.debu.material.uniforms;
    u.asal.value.copy(asalSenter);
    u.arah.value.copy(arahSenter);
    u.kuat.value = k;
    if (G.sinar) {
      const v = G.sinar.material.uniforms,
        V = G.kam.matrixWorldInverse;
      v.asal.value.copy(asalSenter).applyMatrix4(V);
      v.arah.value.copy(arahSenter).transformDirection(V);
      v.kuat.value = k * 0.0062;
      v.jauh.value = Math.max(0.3, -v.asal.value.z);
      v.invP.value.copy(G.kam.projectionMatrixInverse);
      G.sinar.visible = k > 0.01;
    }
  }
  function gantiSenter(nyala) {
    if (nyala && W.baterai < 0.03) {
      A.bunyi('klik', { v: 0.5, laju: 0.8 });
      return;
    }
    W.senter = nyala;
    A.bunyi('klik', { v: 0.6, laju: nyala ? 1 : 0.88 });
    $('s-senter').classList.toggle('nyala', nyala);
  }

  // =====================================================================
  //  HUD
  // =====================================================================
  const btr = $('baterai');
  for (let i = 0; i < 16; i++) btr.append(document.createElement('i'));
  let hudJam = '',
    hudBtr = -1,
    hudPt = null,
    pernahJalan = false; // petunjuk jalan hilang begitu pemain mulai melangkah
  let hudMeter = '';
  function perbaruiHud() {
    const D = C.data,
      mt = [D.nyawa, Math.round(D.hening), Math.round(D.percaya), D.petunjuk.length].join();
    if (mt !== hudMeter) {
      hudMeter = mt;
      const n = $('nyawa');
      for (let i = 0; i < 3; i++) n.children[i].classList.toggle('gugur', i >= D.nyawa);
      n.setAttribute('aria-label', D.nyawa + ' nyawa');
      for (const [k, v] of [
        ['hening', D.hening],
        ['percaya', D.percaya]
      ]) {
        const e = $('m-' + k);
        e.style.transform = `scaleX(${(v / 100).toFixed(2)})`;
        e.parentElement.classList.toggle('lemah', v < 25);
      }
      $('t-buku').dataset.jumlah = D.petunjuk.length || '';
    }
    const m = Math.floor(Math.min(479.9, W.menit)),
      j = (22 + Math.floor(m / 60)) % 24,
      t = String(j).padStart(2, '0') + '.' + String(Math.floor((m % 60) / 5) * 5).padStart(2, '0');
    if (t !== hudJam) $('jam').textContent = hudJam = t;
    const b = Math.ceil(W.baterai * 8);
    if (b !== hudBtr) {
      hudBtr = b;
      for (let i = 0; i < 16; i++)
        btr.children[i].className = i % 8 < b ? ((i + (i > 7 ? 1 : 0)) & 1 ? 'b' : 'a') : '';
      btr.classList.toggle('lemah', b <= 2);
      btr.setAttribute('aria-label', 'Baterai senter ' + Math.round(W.baterai * 100) + '%');
    }
    if (W.laju > 0.5) pernahJalan = true;
    const belum = !pernahJalan && W.lamaMain > 2;
    const pt = jari
      ? belum
        ? S.hp.kidal
          ? 'Geser jari di kanan untuk jalan, di kiri untuk menoleh'
          : 'Geser jari di kiri untuk jalan, di kanan untuk menoleh'
        : ''
      : terkunci()
        ? belum
          ? 'W A S D untuk jalan, Shift untuk lari'
          : ''
        : tanpaKunci
          ? W.lamaMain < 16
            ? 'Tahan klik lalu geser untuk menoleh'
            : ''
          : 'Klik layar untuk menoleh dengan mouse';
    if (pt !== hudPt) {
      hudPt = pt;
      $('petunjuk').textContent = pt;
      $('petunjuk').hidden = !pt;
    }
    const tn = $('tenaga');
    tn.classList.toggle('ada', W.tenaga < 0.985);
    tn.classList.toggle('habis', W.habis);
    tn.firstElementChild.style.transform = `scaleX(${W.tenaga.toFixed(3)})`;
  }
  let tTujuan;
  function tujuan(t, tetap) {
    const e = $('tujuan');
    e.textContent = t;
    e.classList.add('ada');
    clearTimeout(tTujuan);
    if (!tetap) tTujuan = setTimeout(() => e.classList.remove('ada'), 9000);
  }
  let tUcap;
  function teks(siapa, isi, lama = 4) {
    const e = $('ucapan');
    e.children[0].textContent = siapa;
    e.children[1].textContent = isi;
    e.classList.add('ada');
    clearTimeout(tUcap);
    tUcap = setTimeout(() => e.classList.remove('ada'), lama * 1000);
  }
  // Menunggu yang bisa dipercepat dengan ketukan (percakapan, kabar).
  let percepat = null;
  const jedaBisaLewat = ms =>
    new Promise(r => {
      const t = setTimeout(beres, ms),
        ini = beres;
      function beres() {
        clearTimeout(t);
        if (percepat === ini) percepat = null;
        r();
      }
      percepat = ini;
    });
  // Satu kalimat dari naskah: suara + teks. Selesai saat kalimatnya habis atau dilewati.
  let nomorKata = 0;
  async function kata(kode, o = {}) {
    const [siapa, isi] = S.NASKAH[kode],
      n = ++nomorKata,
      baca = 0.9 + isi.length * 0.056;
    const film = keadaan === 'film';
    if (o.di || o.v) o = { ...o };
    const h = A.kata(kode, o);
    teks(S.TOKOH[siapa], isi, film ? 30 : baca + 1.6);
    const r = await Promise.race([h, tunggu(1600)]);
    if (n !== nomorKata) return;
    A.adaSuara = !!r;
    C.siapaBicara = siapa;
    const lama = Math.max(baca, (r?.lama || 0) + 0.25);
    if (film) await jedaBisaLewat(lama * 1000);
    else await tunggu(lama * 1000);
    if (n !== nomorKata) return;
    C.siapaBicara = null;
    if (film) {
      A.diam();
      $('ucapan').classList.remove('ada');
    }
  }
  // Kabar singkat di tengah atas: petunjuk baru, tersimpan, dan semacamnya.
  let tKabar;
  async function kabar(judul, isi, ms = 3000) {
    const e = $('kabar');
    e.children[0].textContent = judul;
    e.children[1].textContent = isi;
    e.classList.add('ada');
    clearTimeout(tKabar);
    tKabar = setTimeout(() => e.classList.remove('ada'), ms);
    if (keadaan === 'film') {
      await jedaBisaLewat(ms);
      clearTimeout(tKabar);
      e.classList.remove('ada');
    }
  }
  // Tulisan besar di layar gelap atau di atas pemandangan.
  async function tulisan(isi, ms = 2200, rendah) {
    const e = $('pembuka-teks'),
      n = nomorAdegan;
    $('pembuka').hidden = false;
    e.textContent = isi;
    e.classList.toggle('rendah', !!rendah);
    e.classList.add('ada');
    await tunggu(ms);
    if (n !== nomorAdegan) return;
    e.classList.remove('ada');
    await tunggu(850);
  }
  // Pilihan jawaban. Hasilnya nomor pilihan.
  let tentukan = null;
  function pilih(daftar) {
    const w = $('pilihan');
    w.textContent = '';
    return new Promise(r => {
      tentukan = i => {
        if (i < 0 || i >= daftar.length) return;
        tentukan = null;
        w.hidden = true;
        A.bunyi('kentongan', { v: 0.16, laju: 1.9 });
        r(i);
      };
      daftar.forEach((d, i) => {
        const b = document.createElement('button'),
          k = document.createElement('kbd'),
          j = document.createElement('b'),
          t = document.createElement('span');
        k.textContent = i + 1;
        j.textContent = d.judul;
        t.textContent = d.teks;
        b.append(k, j, t);
        b.addEventListener('click', e => {
          e.stopPropagation();
          tentukan?.(i);
        });
        w.append(b);
      });
      w.hidden = false;
    });
  }
  // Lingkaran hitungan: diam di semak, menghadapi leak, dan sembahyang.
  let nilaiLingkar = -1,
    isiLingkar = '';
  function lingkar(q, isi = isiLingkar) {
    // dilewati hanya kalau tidak ada yang berubah: angkanya, tulisannya, muncul atau hilangnya
    if (Math.abs(q - nilaiLingkar) < 0.004 && isi === isiLingkar && !q === !nilaiLingkar) return;
    nilaiLingkar = q;
    isiLingkar = isi;
    const e = $('lingkar');
    e.hidden = !q;
    if (!q) return;
    e.querySelector('.isi').style.strokeDashoffset = (100 * (1 - q)).toFixed(1);
    e.lastElementChild.textContent = isi;
  }
  // Menahan layar (atau spasi) sampai penuh.
  let sedangTahan = false;
  function tahan(isi, detik, tiap, saat = 'Tetap hening') {
    let q = 0;
    const n = nomorAdegan,
      ajakanTahan = isi.replace('Tahan', jari ? 'Tahan layar' : 'Tahan klik');
    sedangTahan = false;
    return new Promise(r => {
      penahan = dt => {
        if (n !== nomorAdegan) {
          penahan = null;
          lingkar(0);
          return;
        }
        q = jepit(q + (sedangTahan ? dt / detik : -dt / (detik * 2.5)));
        lingkar(q || 0.001, sedangTahan ? saat : ajakanTahan);
        tiap(q, sedangTahan);
        if (q >= 1) {
          penahan = null;
          lingkar(0);
          r();
        }
      };
    });
  }
  let penahan = null;

  // =====================================================================
  //  TEMPAT YANG BISA DIDEKATI
  // =====================================================================
  let titik = [],
    dekat = null,
    labelDekat = '';
  function cariDekat() {
    let b = null,
      s = 9;
    if (C.sembunyiKini) {
      ajakan(null);
      return;
    }
    const fx = -Math.sin(K.yaw),
      fz = -Math.cos(K.yaw);
    for (const t of titik) {
      if (t.bila && !t.bila()) continue;
      const dx = t.x - W.x,
        dz = t.z - W.z,
        d = Math.hypot(dx, dz);
      if (d > t.r) continue;
      const n = d + (d > 0.6 ? (1 - (dx * fx + dz * fz) / d) * 0.8 : 0);
      if (n < s && (d < 1 || (dx * fx + dz * fz) / d > -0.25)) {
        s = n;
        b = t;
      }
    }
    const l = b ? b.label : '';
    if (b !== dekat || l !== labelDekat) {
      dekat = b;
      labelDekat = l;
      const e = $('ajakan');
      e.hidden = !b;
      if (b) e.lastElementChild.textContent = l;
    }
  }
  const ajakan = v => {
    dekat = v;
    $('ajakan').hidden = !v;
  };
  const aksi = () => {
    if (keadaan !== 'main' || !dekat) return;
    S.hp.sentuh();
    dekat.aksi();
  };

  // =====================================================================
  //  ALUR: JUDUL, FILM, DAN MAIN
  // =====================================================================
  // Setiap adegan punya nomor. Adegan lama berhenti sendiri saat nomornya sudah lewat.
  let nomorAdegan = 0;
  const berlaku = n => n === nomorAdegan;
  const adegan = k => {
    keadaan = k;
    tentukan = null;
    $('pilihan').hidden = true;
    return ++nomorAdegan;
  };
  const jedaAdegan = async (ms, n) => {
    await tunggu(ms);
    return berlaku(n);
  };
  const LAPIS = ['judul', 'pembuka', 'hud', 'sentuh', 'canangan', 'lewat'];
  const sahkah = p => p?.data?.versi === 'demo1';
  const lapis = (...n) => {
    document.body.classList.remove('film');
    document.body.classList.toggle('canang', n.includes('canangan'));
    for (const x of LAPIS) $(x).hidden = !n.includes(x);
    $('sentuh').hidden = !(jari && n.includes('hud') && keadaan === 'main');
  };
  let gelapKini = 1,
    gelapTuju = 0,
    lajuGelap = 1.4;
  const tirai = (v, d = 0.8) => {
    gelapTuju = v;
    lajuGelap = 1 / Math.max(0.01, d);
  };
  const potret = () => lebar < tinggi * 0.9;

  // Jalur kamera untuk adegan film: dari titik ke titik.
  function film(titikKam, lama, o = {}) {
    let t = 0;
    const n = titikKam.length - 1,
      a = titikKam.map(p => new V3(...p[0])),
      b = titikKam.map(p => new V3(...p[1])),
      ka = n > 1 ? new THREE.CatmullRomCurve3(a, false, 'centripetal') : null,
      kb = n > 1 ? new THREE.CatmullRomCurve3(b, false, 'centripetal') : null;
    const f = (kam, dt) => {
      t = Math.min(lama, t + dt);
      let q = t / lama;
      q = o.rata ? q : q * q * (3 - 2 * q);
      if (n > 1) {
        ka.getPoint(q, _p);
        kb.getPoint(q, _t);
      } else {
        _p.lerpVectors(a[0], a[1] || a[0], q);
        _t.lerpVectors(b[0], b[1] || b[0], q);
      }
      kam.position.copy(_p);
      kam.lookAt(_t);
      G.wayan.grup.visible = true;
    };
    f.fov = o.fov;
    f.langsung = o.langsung;
    K.film = f;
  }

  function masukFilm() {
    M.x = M.y = 0;
    M.tombol.clear();
    M.lari = false;
    $('s-lari').classList.remove('nyala');
    ajakan(null);
    lingkar(0);
    penahan = null;
    percepat?.();
    $('tujuan').classList.remove('ada');
    $('ucapan').classList.remove('ada');
    $('kabar').classList.remove('ada');
    lapis('hud');
    lepasKunci();
  }
  // Kembali mengendalikan Wayan setelah adegan film.
  function main(p, nyala = true) {
    const n = adegan('main');
    K.film = K.arahFilm = K.pandang = K.isiDi = null;
    C.isi = 0;
    W.jongkok = false;
    W.ketuk = 0;
    taruhWayan(p.x, p.z, p.yaw, p.y ?? 0.5);
    lapis('hud', ...(mesin.lewati ? ['lewat'] : []));
    aturKamera(0.016, true);
    W.senter = false;
    G.kuatSenter = 0;
    tirai(0, 0.9);
    if (nyala)
      setTimeout(() => {
        if (berlaku(n) && !W.senter && W.baterai > 0.05) gantiSenter(true);
      }, 420);
    mintaKunci();
    return n;
  }

  // ditinggal: pemain berikutnya langsung ditawari mulai dari awal
  function tampilJudul(ditinggal) {
    adegan('judul');
    A.diam();
    $('pembuka-teks').classList.remove('ada');
    masukFilm();
    C.bersihkanAkhir();
    C.data = C.baru();
    C.bersihkanSore();
    C.pemburu.hilang();
    suasana('malam');
    A.aturSerangga(1, 0.5);
    const sah = sahkah(simpan.baca('ronda', null));
    $('t-lanjut').hidden = !sah;
    const utama = !sah || ditinggal === true;
    $('t-mulai').textContent = utama ? 'Mulai' : 'Mulai dari awal';
    $('t-mulai').className = utama ? 'lontar' : 'polos';
    $('t-mulai').style.order = utama ? -1 : '';
    $('t-lanjut').className = utama ? 'polos' : 'lontar';
    lapis('judul');
    W.senter = true;
    W.baterai = 1;
    W.menit = 0;
    A.modeJudul = true;
    taruhWayan(-0.35, 42.6, 0.12);
    W.yaw = 0.12;
    susunJudul();
    C.isiSuasana();
    gelapKini = 1;
    tirai(0, 2.2);
  }
  /* HP bisa mengosongkan gambar saat aplikasi lama ditinggal. Desanya disusun lagi,
     lalu ronda dilanjutkan dari tempat semula, dalam keadaan dijeda. */
  async function pulihkan() {
    const ronda = keadaan === 'main' || (keadaan === 'jeda' && dariKeadaan === 'main'),
      p = ronda ? JSON.parse(JSON.stringify(posisi())) : null;
    keadaan = 'x';
    if (S.hp.mengatur) S.hp.selesaiAtur();
    while (document.hidden) await new Promise(r => document.addEventListener('visibilitychange', r, { once: true }));
    tutupPanel();
    await muat();
    if (!G.layar) return;
    tutupMuat();
    if (!p) return tampilJudul();
    mulaiMain(p);
    bukaPanel('jeda');
  }
  // Letak kamera judul menyesuaikan bentuk layar.
  function susunJudul() {
    if (keadaan !== 'judul') return;
    const p = potret();
    let t = 0;
    const a = p ? [0.75, 1.02, 46.1] : [1.5, 0.92, 46],
      b = p ? [-7.6, 4.9, 22] : [-8.5, 3.9, 20];
    const f = (kam, dt) => {
      t += dt;
      const g = kurangGerak ? 0 : 1;
      kam.position.set(a[0] + Math.sin(t * 0.11) * 0.12 * g, a[1] + Math.sin(t * 0.17) * 0.05 * g, a[2]);
      kam.lookAt(b[0] + Math.sin(t * 0.07) * 0.3 * g, b[1], b[2]);
      G.wayan.grup.visible = true;
    };
    f.fov = p ? 68 : 52;
    f.langsung = true;
    K.film = f;
    K.arahFilm = new V3(-0.26, -0.075, -1).normalize();
  }

  // Cerita dari awal: sore Pengerupukan.
  function mulaiCerita() {
    A.nyalakan();
    A.bukaPemutar();
    A.modeJudul = false;
    C.bersihkanAkhir();
    C.mulaiHitung();
    // simpanan lama baru tertimpa saat malam yang baru dimulai
    C.data = C.baru();
    C.canangan();
  }
  // Setelah pawai: desa padam, kecuali satu jendela.
  async function pembukaMalam() {
    const n = adegan('pembuka');
    A.modeJudul = false;
    masukFilm();
    C.data = Object.assign(C.baru(), { detik: C.data.detik });
    C.bersihkanAkhir();
    C.bersihkanSore();
    C.pemburu.hilang();
    mesin.lewati = () => mulaiMain();
    Object.assign(W, { menit: 0, baterai: 1, senter: false, tenaga: 1, habis: false });
    G.kuatSenter = 0;
    lapis('pembuka', 'lewat');
    gelapKini = 1;
    tirai(1, 0.1);
    A.aturSerangga(1, 1.5);
    A.siapkanKata(['w1', 'w2', 'w3', 'w_ibu', 'ibu1', 'ibu2']);
    if (!(await jedaAdegan(500, n))) return;
    suasana('malam');
    C.aturMalam();
    await tulisan('Malam Nyepi.', 1700);
    if (!berlaku(n)) return;
    await tulisan('Semua lampu padam.', 1900);
    if (!berlaku(n)) return;
    taruhWayan(P.mulai.x, P.mulai.z, P.mulai.arah);
    const { x: jx, y: jy, z: jz } = G.desa.jendela,
      pt = potret();
    film(
      [
        [
          [pt ? 0 : 2.5, 12, 66],
          [jx + 3, 6.5, 6]
        ],
        [
          [pt ? -7 : -4.5, 8.6, 54],
          [jx + 0.6, 3.6, jz - 5]
        ],
        [
          [pt ? -12.4 : -10.2, 4.6, 42.5],
          [jx - (pt ? 0 : 0.6), 2.3, jz]
        ]
      ],
      9.5,
      { fov: pt ? 62 : 48, langsung: true }
    );
    tirai(0, 3);
    A.bunyi('gong', { v: 0.6, gema: 0.35, tunda: 2.4, jalur: A.musik });
    if (!(await jedaAdegan(3300, n))) return;
    await tulisan('Kecuali satu.', 3600, true);
    if (!(await jedaAdegan(400, n))) return;
    tirai(1, 0.7);
    if (!(await jedaAdegan(800, n))) return;
    mulaiMain();
  }
  // Mulai meronda: dari awal malam, atau dari simpanan.
  function mulaiMain(dari) {
    A.modeJudul = false;
    mesin.lewati = null;
    masukFilm();
    C.bersihkanAkhir();
    C.mulaiHitung();
    C.data = Object.assign(C.baru(), dari?.data ? JSON.parse(JSON.stringify(dari.data)) : { detik: C.data.detik });
    C.aturMalam();
    C.sembunyiKini = null;
    C.tundaBisik = 0;
    C.mulaiRumah();
    C.bersihkanSore();
    C.pemburu.hilang();
    suasana('malam');
    A.aturSerangga(1, 1);
    Object.assign(W, {
      menit: dari?.menit ?? 0,
      baterai: Math.max(0.3, dari?.baterai ?? 1),
      tenaga: 1,
      habis: false,
      lamaMain: 0
    });
    gelapKini = 1;
    const awal = dari
        ? { x: dari.x, y: dari.y || 0, z: dari.z, yaw: dari.yaw }
        : { x: P.mulai.x, z: P.mulai.z, yaw: 0.34 },
      n = main(awal);
    tirai(0, 1.6);
    G.wayan.perbarui(0.016, { senter: false });
    if (C.data.petunjuk.length >= 2) C.pemburu.jadwal(35 * C.aturan.jeda);
    fajarKini = -1;
    const nanti = (ms, f) => setTimeout(() => berlaku(n) && f(), ms);
    if (!dari) {
      nanti(1700, () => kata('w1'));
      nanti(5400, () => kata('w2'));
      nanti(7600, () => tujuan(C.tujuan()));
      nanti(11800, petunjukKendali);
    } else nanti(1300, () => tujuan(C.tujuan()));
  }
  const petunjukKendali = () =>
    teks(
      '',
      jari
        ? 'Matikan senter kalau tidak perlu. Baterainya terisi saat senter mati.'
        : 'Tekan F untuk mematikan senter. Baterainya terisi saat senter mati.',
      5
    );

  const posisi = () => ({
    x: +W.x.toFixed(2),
    y: +W.y.toFixed(2),
    z: +W.z.toFixed(2),
    yaw: +K.yaw.toFixed(2),
    menit: Math.round(W.menit),
    baterai: +W.baterai.toFixed(2),
    data: C.data
  });
  const simpanRonda = () => simpan.tulis('ronda', posisi());

  // =====================================================================
  //  PANEL
  // =====================================================================
  const panel = $('panel');
  let isiSebelum = null,
    dariKeadaan = 'main'; // keadaan sebelum dijeda
  const bisaJeda = () => keadaan === 'main' || keadaan === 'film' || keadaan === 'pembuka';
  function bukaPanel(isi) {
    if (!panel.open) isiSebelum = null;
    else if (isi !== panel.dataset.isi) isiSebelum = panel.dataset.isi;
    panel.dataset.isi = isi;
    if (!panel.open) {
      try {
        panel.showModal();
      } catch {
        panel.setAttribute('open', '');
      }
    }
    document.body.classList.add('berpanel');
    if (bisaJeda()) {
      dariKeadaan = keadaan;
      keadaan = 'jeda';
      M.tombol.clear();
      M.x = M.y = 0;
      sedangTahan = false;
      if (dariKeadaan === 'main') {
        lepasKunci();
        simpanRonda();
      }
      S.jam.bekukan();
      A.jeda(true);
    }
    if (isi === 'cara') isiCara();
    if (isi === 'atur') {
      $('a-grafis').querySelector(`[value=${G.namaMutu}]`).checked = true;
      // mengganti grafis berarti membangun ulang desa: di tengah adegan tidak bisa
      const y = keadaan === 'jeda' && dariKeadaan !== 'main';
      $('a-grafis').disabled = y;
      $('a-catat').textContent = y
        ? 'Grafis bisa diganti dari menu utama atau saat sedang meronda.'
        : 'Kalau gambarnya patah-patah atau HP cepat panas, pilih yang lebih ringan.';
      $('a-tombol').hidden = !jari;
    }
    if (isi === 'buku') bukaBuku(bagianBuku);
    C.segarkanSaran();
    const i = panel.querySelector('#p-' + isi);
    (i?.querySelector('.pilih, [aria-pressed=true]') || i?.querySelector('a.lontar, button.lontar'))?.focus({
      preventScroll: true
    });
    // di layar sentuh tidak ada tombol yang perlu ditandai sebagai pilihan awal
    if (jari) panel.focus({ preventScroll: true });
    panel.scrollTop = 0;
    const g = i?.querySelector('.isi');
    if (g) g.scrollTop = 0;
    tandaiUjung();
  }
  // Isi panel memudar di pinggir bawah selama masih ada yang bisa digulir.
  function tandaiUjung() {
    for (const e of panel.querySelectorAll('.isi'))
      e.classList.toggle('ujung', e.scrollHeight - e.scrollTop - e.clientHeight < 6);
  }
  panel.addEventListener('scroll', tandaiUjung, true);
  addEventListener('resize', tandaiUjung);
  function tutupPanel() {
    if (panel.open) panel.close?.();
    panel.removeAttribute('open');
    document.body.classList.remove('berpanel');
    S.hp.fokus();
    A.jeda(false);
    S.jam.cairkan();
    if (keadaan === 'jeda') {
      keadaan = dariKeadaan;
      if (keadaan === 'main') mintaKunci();
    }
  }
  // Kembali ke panel sebelumnya, atau menutupnya.
  function mundurPanel() {
    if (isiSebelum) {
      panel.dataset.isi = isiSebelum;
      isiSebelum = null;
      tandaiUjung();
    } else tutupPanel();
  }
  // Tombol kembali di HP Android. Hasil 'keluar' berarti aplikasinya boleh ditutup.
  function kembali() {
    if (keadaan === 'muat') return 'keluar';
    if (S.hp.mengatur) S.hp.selesaiAtur();
    else if (panel.open) panel.dataset.isi === 'tamat' ? keJudul() : mundurPanel();
    else if (bisaJeda()) bukaPanel('jeda');
    else if (keadaan === 'judul') bukaPanel('keluar');
    return 'sudah';
  }
  // Telepon masuk, pindah aplikasi, layar mati, atau HP ditegakkan: berhenti dan diam.
  function henti() {
    if (bisaJeda() && !panel.open) bukaPanel('jeda');
    A.jeda(true);
  }
  function lanjut() {
    if (keadaan !== 'jeda' && !document.hidden) A.jeda(false);
  }
  // Mengatur letak dan ukuran tombol: panelnya menepi dulu, lalu kembali ke Pengaturan.
  function aturTombol() {
    const dulu = isiSebelum;
    if (panel.open) panel.close?.();
    panel.removeAttribute('open');
    document.body.classList.remove('berpanel');
    S.hp.aturTombol(() => {
      bukaPanel('atur');
      isiSebelum = dulu;
    });
  }
  function keJudul(ditinggal) {
    keadaan = 'x';
    tutupPanel();
    tampilJudul(ditinggal);
  }
  let bagianBuku = 'petunjuk';
  function bukaBuku(k) {
    bagianBuku = k;
    for (const b of $('p-buku').querySelectorAll('[data-buku]')) b.setAttribute('aria-pressed', b.dataset.buku === k);
    const e = $('buku-isi');
    e.dataset.bagian = k;
    C.isiBuku(k, e);
    panel.scrollTop = e.scrollTop = 0;
    tandaiUjung();
  }
  function isiCara() {
    const b = jari
        ? [
            ['Jalan', `Geser jari di sisi ${S.hp.kidal ? 'kanan' : 'kiri'} layar`],
            ['Menoleh', `Geser jari di sisi ${S.hp.kidal ? 'kiri' : 'kanan'} layar`],
            ['Lari', 'Tombol orang berlari, tenaga berkurang'],
            ['Senter', 'Tombol senter, baterai terisi saat mati'],
            ['Interaksi', 'Tombol yang muncul saat dekat sesuatu'],
            ['Tombol', 'Letak dan ukurannya bisa kamu ubah di Pengaturan'],
            ['Buku', 'Petunjuk, kisah tiap rumah, peta, dan arti istilah'],
            ['Rumah', 'Masuki tiap pekarangan. Warga yang kamu bantu memberi bekal.'],
            ['Leak', 'Lari ke semak yang ada kunang-kunang, lalu diam. Semak yang tipis tidak aman.'],
            ['Pelinggih', 'Taruh canang untuk menyimpan. Leak menjauh sebentar.']
          ]
        : [
            ['Jalan', 'W A S D atau tombol panah'],
            ['Menoleh', 'Gerakkan mouse'],
            ['Lari', 'Tahan Shift, tenaga berkurang'],
            ['Senter', 'F, baterai terisi saat mati'],
            ['Interaksi', 'E saat dekat sesuatu'],
            ['Buku', 'B: petunjuk, kisah tiap rumah, peta, dan arti istilah'],
            ['Jeda', 'Esc atau P'],
            ['Rumah', 'Masuki tiap pekarangan. Warga yang kamu bantu memberi bekal.'],
            ['Leak', 'Lari ke semak yang ada kunang-kunang, lalu diam. Semak yang tipis tidak aman.'],
            ['Pelinggih', 'Taruh canang untuk menyimpan. Leak menjauh sebentar.']
          ],
      d = $('cara-isi');
    d.textContent = '';
    for (const [a, c] of b) {
      const t = document.createElement('dt'),
        u = document.createElement('dd');
      t.textContent = a;
      u.textContent = c;
      d.append(t, u);
    }
  }
  panel.addEventListener('cancel', e => {
    e.preventDefault();
    if (panel.dataset.isi !== 'tamat') mundurPanel();
  });
  panel.addEventListener('click', e => {
    const bk = e.target.closest('[data-buku]')?.dataset.buku;
    if (bk) {
      A.bunyi('semak', { v: 0.2, laju: 1.5 });
      return bukaBuku(bk);
    }
    const k = e.target.closest('[data-ke]')?.dataset.ke;
    if (!k) return;
    A.bunyi('kentongan', { v: 0.16, laju: 1.9 });
    if (k === 'tutup') tutupPanel();
    else if (k === 'balik') mundurPanel();
    else if (k === 'judul') keJudul();
    else if (k === 'keluar') S.hp.keluar();
    else if (k === 'tombol') aturTombol();
    else if (k === 'salin') C.salinNomor(e.target);
    else if (k === 'ulang') {
      keadaan = 'x';
      tutupPanel();
      mulaiCerita();
    } else bukaPanel(k);
  });
  $('a-terang').value = atur.terang;
  $('a-volume').value = atur.volume;
  $('a-peka').value = atur.peka;
  A.volume = atur.volume;
  for (const k of ['terang', 'volume', 'peka'])
    $('a-' + k).addEventListener('input', e => {
      atur[k] = +e.target.value;
      if (k === 'volume') {
        A.jeda(false);
        A.aturVolume(atur.volume);
      }
      simpan.tulis('atur', atur);
    });
  $('a-getar').checked = atur.getar;
  $('a-getar').addEventListener('change', e => {
    atur.getar = e.target.checked;
    simpan.tulis('atur', atur);
    // contohnya langsung terasa, walau sedang dijeda
    if (atur.getar) S.hp.contohGetar();
  });
  $('a-grafis').addEventListener('change', async e => {
    atur.grafis = e.target.value;
    simpan.tulis('atur', atur);
    const p = keadaan === 'jeda' ? JSON.parse(JSON.stringify(posisi())) : null;
    keadaan = 'x';
    tutupPanel();
    await muat();
    tutupMuat();
    p ? mulaiMain(p) : tampilJudul();
  });

  // =====================================================================
  //  KENDALI
  // =====================================================================
  const modeJari = v => {
    if (v === jari) return;
    jari = v;
    document.body.classList.toggle('jari', v);
    $('sentuh').hidden = !v || $('hud').hidden || keadaan !== 'main';
  };
  document.body.classList.toggle('jari', jari);
  addEventListener('touchstart', () => modeJari(true), { passive: true });
  const TOMBOL = {
    KeyW: 'maju',
    ArrowUp: 'maju',
    KeyS: 'mundur',
    ArrowDown: 'mundur',
    KeyA: 'kiri',
    ArrowLeft: 'kiri',
    KeyD: 'kanan',
    ArrowRight: 'kanan',
    ShiftLeft: 'lari',
    ShiftRight: 'lari'
  };
  addEventListener('keydown', e => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const t = TOMBOL[e.code];
    if (keadaan === 'main') {
      if (t) {
        M.tombol.add(t);
        modeJari(false);
        e.preventDefault();
      } else if (e.repeat) return;
      else if (e.code === 'KeyF') gantiSenter(!W.senter);
      else if (e.code === 'KeyE' || e.code === 'Enter' || e.code === 'Space') {
        aksi();
        e.preventDefault();
      } else if (e.code === 'KeyB') bukaPanel('buku');
      else if (e.code === 'KeyP' || e.code === 'Escape') bukaPanel('jeda');
    } else if (keadaan === 'film' || keadaan === 'pembuka') {
      if (/^Digit[1-3]$/.test(e.code) && tentukan) tentukan(+e.code[5] - 1);
      else if (e.code === 'Space' || e.code === 'KeyE') {
        if (e.target.tagName === 'BUTTON') return;
        sedangTahan = true;
        if (!e.repeat) percepat?.();
        e.preventDefault();
      } else if (e.code === 'Escape' && !e.repeat) mesin.lewati?.();
    } else if (panel.open && panel.dataset.isi === 'buku' && e.code === 'KeyB' && !e.repeat) tutupPanel();
  });
  addEventListener('keyup', e => {
    if (e.code === 'Space' || e.code === 'KeyE') sedangTahan = false;
    const t = TOMBOL[e.code];
    if (t) M.tombol.delete(t);
  });
  addEventListener('blur', () => {
    M.tombol.clear();
    sedangTahan = false;
  });
  // Saat film: ketuk layar untuk melanjutkan kalimat, tahan untuk hening.
  addEventListener('pointerdown', e => {
    // defaultPrevented: jarinya sedang mengangkat bunga canang
    if (keadaan !== 'film' || e.defaultPrevented || e.target.closest('button')) return;
    sedangTahan = true;
    if (!tentukan) percepat?.();
  });
  for (const v of ['pointerup', 'pointercancel']) addEventListener(v, () => (sedangTahan = false));
  addEventListener('contextmenu', e => e.preventDefault());
  function bacaTombol() {
    if (jari) return;
    const t = M.tombol;
    M.x = (t.has('kanan') ? 1 : 0) - (t.has('kiri') ? 1 : 0);
    M.y = (t.has('maju') ? 1 : 0) - (t.has('mundur') ? 1 : 0);
    M.lari = t.has('lari');
  }
  const toleh = (dx, dy) => {
    K.yaw -= dx;
    K.pitch = jepit(K.pitch - dy, -0.95, 1.1);
  };
  addEventListener('gesturestart', e => e.preventDefault());
  // mouse: terkunci bila boleh, kalau tidak pakai tahan-geser
  let tanpaKunci = false,
    seret = false,
    gagalKunci = 0;
  const terkunci = () => !!document.pointerLockElement,
    kunciGagal = () => {
      if (!pernahKunci && ++gagalKunci > 1) tanpaKunci = true;
    };
  const mintaKunci = () => {
    if (jari || tanpaKunci || terkunci()) return;
    const e = $('panggung');
    if (!e.requestPointerLock) {
      tanpaKunci = true;
      return;
    }
    try {
      e.requestPointerLock()?.catch?.(() => {});
    } catch {
      kunciGagal();
    }
  };
  document.addEventListener('pointerlockerror', kunciGagal);
  let pernahKunci = false,
    lepasSendiri = false; // dilepas oleh game, bukan karena pemain menekan Esc
  function lepasKunci() {
    if (!terkunci()) return;
    lepasSendiri = true;
    document.exitPointerLock();
  }
  document.addEventListener('pointerlockchange', () => {
    if (terkunci()) {
      pernahKunci = true;
      if (keadaan !== 'main') lepasKunci();
    } else if (lepasSendiri) lepasSendiri = false;
    else if (keadaan === 'main' && pernahKunci) bukaPanel('jeda');
  });
  $('panggung').addEventListener('pointerdown', e => {
    if (keadaan !== 'main' || e.pointerType === 'touch') return;
    modeJari(false);
    seret = true;
    mintaKunci();
  });
  addEventListener('pointerup', e => {
    if (e.pointerType !== 'touch') seret = false;
  });
  addEventListener('mousemove', e => {
    if (keadaan !== 'main' || jari) return;
    if (terkunci()) {
      if (Math.abs(e.movementX) < 400) toleh(e.movementX * 0.0021 * atur.peka, e.movementY * 0.0019 * atur.peka);
    } else if (seret) toleh(e.movementX * 0.0042 * atur.peka, e.movementY * 0.0036 * atur.peka);
  });
  // sentuhan: kiri untuk jalan, kanan untuk menoleh
  {
    const stik = $('stik'),
      knop = stik.firstElementChild;
    let id = null,
      R = 46,
      ox = 0,
      oy = 0;
    const kiri = $('area-kiri'),
      lepas = e => {
        if (e.pointerId !== id) return;
        id = null;
        M.x = M.y = 0;
        knop.style.transform = '';
        S.hp.pasangkan('stik');
      };
    kiri.addEventListener('pointerdown', e => {
      if (id !== null) return;
      id = e.pointerId;
      kiri.setPointerCapture?.(id);
      const s = S.hp.skala('stik'),
        r = 66 * s;
      R = 46 * s;
      ox = S.hp.kidal ? jepit(e.clientX, lebar * 0.56, lebar - r) : jepit(e.clientX, r, lebar * 0.44);
      oy = jepit(e.clientY, 74 + r, tinggi - r);
      stik.style.cssText = `--s:${s};left:${ox - 59 * s}px;top:${oy - 59 * s}px;right:auto;bottom:auto;opacity:1`;
    });
    kiri.addEventListener('pointermove', e => {
      if (e.pointerId !== id) return;
      let x = e.clientX - ox,
        y = e.clientY - oy;
      const d = Math.hypot(x, y);
      if (d > R) {
        x *= R / d;
        y *= R / d;
      }
      knop.style.transform = `translate(${x}px,${y}px)`;
      const m = jepit((Math.min(d, R) / R - 0.14) / 0.8),
        q = d > 1 ? m / Math.min(d, R) : 0;
      M.x = x * q;
      M.y = -y * q;
    });
    for (const v of ['pointerup', 'pointercancel', 'lostpointercapture']) kiri.addEventListener(v, lepas);
  }
  {
    const a = $('area-kanan');
    let id = null,
      x = 0,
      y = 0;
    a.addEventListener('pointerdown', e => {
      if (id !== null) return;
      id = e.pointerId;
      a.setPointerCapture?.(id);
      x = e.clientX;
      y = e.clientY;
    });
    a.addEventListener('pointermove', e => {
      if (e.pointerId !== id) return;
      const k = (2.5 / Math.min(lebar, tinggi, 620)) * atur.peka;
      toleh((e.clientX - x) * k, (e.clientY - y) * k * 0.8);
      x = e.clientX;
      y = e.clientY;
    });
    for (const v of ['pointerup', 'pointercancel', 'lostpointercapture'])
      a.addEventListener(v, e => {
        if (e.pointerId === id) id = null;
      });
  }
  $('s-lari').addEventListener('pointerdown', e => {
    e.preventDefault();
    S.hp.sentuh();
    M.lari = !M.lari;
    $('s-lari').classList.toggle('nyala', M.lari);
  });
  $('s-senter').addEventListener('pointerdown', e => {
    e.preventDefault();
    S.hp.sentuh();
    gantiSenter(!W.senter);
  });
  // Browser tidak mengirim 'click' kalau ada dua jari di layar, misalnya saat jempol kiri
  // masih di stik. Ketukan pada tombol dikirim sendiri supaya tetap jalan.
  {
    const jariKini = new Map();
    let tadi = -1e9;
    const turun = e => {
        if (e.pointerType !== 'touch') return;
        jariKini.set(e.pointerId, { x: e.clientX, y: e.clientY, b: e.target.closest?.('button'), ramai: false });
        if (jariKini.size > 1) for (const q of jariKini.values()) q.ramai = true;
      },
      naik = e => {
        const q = jariKini.get(e.pointerId);
        jariKini.delete(e.pointerId);
        if (e.type !== 'pointerup' || !q?.ramai || !q.b?.isConnected) return;
        if (Math.hypot(e.clientX - q.x, e.clientY - q.y) > 24) return;
        tadi = performance.now();
        q.b.click();
      };
    addEventListener('pointerdown', turun, true);
    addEventListener('pointerup', naik, true);
    addEventListener('pointercancel', naik, true);
    // jaga-jaga kalau ada browser yang tetap mengirim 'click'-nya
    addEventListener(
      'click',
      e => {
        if (!e.isTrusted || performance.now() - tadi > 500) return;
        e.stopImmediatePropagation();
        e.preventDefault();
      },
      true
    );
  }
  $('ajakan').addEventListener('click', aksi);
  $('t-jeda').addEventListener('click', () => keadaan === 'main' && bukaPanel('jeda'));
  $('t-buku').addEventListener('click', () => keadaan === 'main' && bukaPanel('buku'));
  const klik = (id, f) =>
    $(id).addEventListener('click', () => {
      A.nyalakan();
      A.bukaPemutar();
      A.bunyi('kentongan', { v: 0.3, laju: 1.5, gema: 0.3 });
      f();
    });
  klik('t-mulai', mulaiCerita);
  klik('t-lanjut', () => mulaiMain(simpan.baca('ronda', null)));
  klik('t-cara', () => bukaPanel('cara'));
  klik('t-atur', () => bukaPanel('atur'));
  klik('t-kredit', () => bukaPanel('kredit'));
  klik('t-saran', () => bukaPanel('saran'));
  $('t-lewati').addEventListener('click', () => mesin.lewati?.());
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) henti();
    else lanjut();
  });
  addEventListener('pointerdown', () => {
    if (keadaan === 'judul') {
      A.nyalakan();
    }
  });

  // =====================================================================
  //  PUTARAN UTAMA
  // =====================================================================
  function ukurLayar() {
    lebar = innerWidth;
    tinggi = innerHeight;
    if (!G.gambar) return;
    const d = Math.min(devicePixelRatio || 1, G.mutu.skala) * skala;
    G.dpr = d;
    G.gambar.setPixelRatio(1);
    G.gambar.setSize(Math.round(lebar * d), Math.round(tinggi * d), false);
    G.layar?.ukur(lebar * d, tinggi * d);
    const s = (tinggi * d) / 720;
    G.langit.bintang.material.uniforms.skala.value = Math.max(0.8, (Math.min(lebar, tinggi) * d) / 720);
    G.kunang.material.uniforms.skala.value = s;
    G.debu.material.uniforms.skala.value = s;
  }
  addEventListener('resize', () => {
    ukurLayar();
    susunJudul();
  });

  // Kalau perangkat kewalahan, ketajaman diturunkan pelan-pelan; naik lagi bila lega.
  let hMs = 0,
    hN = 0,
    lega = 0;
  let fps = 0; // rata-rata gambar per detik, ikut dikirim bersama saran
  /* Di HP, mode hemat baterai cukup 30 gambar per detik supaya tidak cepat panas,
     dan layar 120 Hz dibatasi 60. Angkanya jarak terpendek antargambar (milidetik). */
  const hemat = () => jari && G.namaMutu === 'rendah',
    jarakGambar = () => (hemat() ? 28 : jari ? 10.5 : 0);
  function jagaLancar(ms) {
    fps = fps ? fps + (1000 / Math.max(1, ms) - fps) * 0.004 : 1000 / Math.max(1, ms);
    hMs += ms;
    if (++hN < 45) return;
    const r = hMs / hN / (hemat() ? 2 : 1);
    hMs = hN = 0;
    if (r > 27 && skala > 0.5) {
      skala = Math.max(0.5, skala * (r > 45 ? 0.75 : 0.88));
      lega = -14;
      ukurLayar();
    } else if (r > 36 && skala <= 0.5 && G.namaMutu !== 'rendah' && !G.sudahSaran) {
      G.sudahSaran = true;
      teks('', 'Kalau gambarnya patah-patah, pilih grafis yang lebih ringan di Pengaturan.', 6);
    } else if (r < 18 && skala < 1 && ++lega > 6) {
      skala = Math.min(1, skala * 1.08);
      lega = -6;
      ukurLayar();
    }
  }

  // Menjelang jam enam, kaki langit di timur pelan-pelan terang.
  let fajarKini = -1;
  function fajar() {
    const f = Math.floor(jepit((W.menit - 405) / 75) * 8);
    if (f === fajarKini || G.suasana !== 'malam') return;
    if (fajarKini < 0 && !f) {
      fajarKini = 0;
      return;
    }
    fajarKini = f;
    const a = S.SUASANA.malam,
      b = S.SUASANA.pagi,
      q = Math.pow(f / 8, 1.6),
      c = {},
      lerp = (x, y, k) => x.map((v, i) => v + (y[i] - v) * k);
    for (const k in a) c[k] = a[k];
    c.atas = lerp(a.atas, b.atas, q * 0.03);
    c.tepi = lerp(a.tepi, b.tepi, q * 0.085);
    c.hangat = b.hangat.map(v => v * q * 0.1);
    c.surya = b.surya;
    c.gunung = lerp(a.gunung, b.gunung, q * 0.03);
    c.pohon = lerp(a.pohon, b.pohon, q * 0.03);
    c.bima = 1 - q * 0.8;
    G.langit.ganti(c);
    G.adegan.fog.color.setRGB(...lerp(a.kabut, b.kabut, q * 0.03));
    G.kubahCahaya.intensity = 0.15 + q * 0.12;
    G.redupBintang = 1 - q * 0.75;
  }

  // Yang jauh tidak digambar, dan yang agak jauh memakai versi ringan.
  const kamSaring = new V3();
  function saring() {
    const c = kamSaring,
      { jarak, dekat } = G.mutu,
      tinggiKam = Math.max(0, c.y - 12),
      kotak = (x0, z0, x1, z1) =>
        Math.hypot(Math.max(x0 - c.x, 0, c.x - x1), Math.max(z0 - c.z, 0, c.z - z1), tinggiKam);
    for (const m of G.desa.rumput) {
      const s = m.boundingSphere;
      m.visible = Math.hypot(s.center.x - c.x, s.center.z - c.z) - s.radius < 17 + jarak * 0.2;
    }
    for (const m of G.desa.mesh) {
      if (m.name === 'tanah' || m.name === 'air') continue;
      const { min: a, max: b } = m.geometry.boundingBox,
        d = kotak(a.x, a.z, b.x, b.z);
      m.visible = d < jarak;
      if (m.jauh) {
        // pasangan dekat dan jauh memakai petak yang sama, jadi selalu tepat satu yang tampil
        const [x, z] = m.petak,
          rinci = kotak(x, z, x + S.PETAK, z + S.PETAK) < dekat;
        if (rinci !== (m.jauh === 1)) m.visible = false;
      }
      m.castShadow = m.bayang && d < 26;
    }
    for (const [grup, jauh] of [
      [C.rumah.semak, jarak],
      [C.rumah.diam, 34]
    ])
      for (const m of grup?.children || []) {
        const { min: a, max: b } = m.geometry.boundingBox;
        m.visible = kotak(a.x, a.z, b.x, b.z) < jauh;
      }
  }

  let tSimpan = 0,
    tSaring = 0,
    pajanan = 9;
  function langkah(dt) {
    waktu += dt;
    S.global.waktu.value = waktu;
    const w = G.wayan,
      main = keadaan === 'main';
    if (main) {
      W.lamaMain = (W.lamaMain || 0) + dt;
      bacaTombol();
      gerak(dt);
      {
        // di demo, malamnya berhenti sebelum fajar
        const l = Math.floor(W.menit / 60);
        W.menit = Math.min(355, W.menit + (dt * 60) / C.aturan.jam);
        fajar();
        const b = Math.floor(W.menit / 60);
        if (b > l) A.kentongan(Math.min(6, ((22 + b - 1) % 12) + 1), { x: P.kulkul.x, y: 5, z: P.kulkul.z });
      }
      cariDekat();
      perbaruiHud();
      if ((tSimpan += dt) > 5) {
        tSimpan = 0;
        simpanRonda();
      }
    } else W.laju = redam(W.laju || 0, 0, 8, dt);
    w.grup.position.set(W.x, W.y, W.z);
    w.grup.rotation.y = W.yaw;
    C.gerakFilm?.(dt);
    if (keadaan !== 'jeda' && w.grup.visible !== false) {
      _d.copy(K.arahFilm || arahSenter);
      let lirik = 0,
        kepala;
      if (K.pandang) {
        const x = K.pandang.x - W.x,
          z = K.pandang.z - W.z;
        lirik = jepit(selisihSudut(W.yaw, Math.atan2(-x, -z)), -1, 1);
        kepala = Math.atan2(K.pandang.y - W.y - 1.58, Math.hypot(x, z));
      }
      const omong = C.siapaBicara === 'wayan';
      w.perbarui(dt, {
        laju: W.laju,
        arah: W.laju > 0.1 ? selisihSudut(W.yaw, Math.atan2(-W.vx, -W.vz)) : 0,
        ketuk: W.ketuk,
        lari: W.lari && main,
        tengok: jepit(Math.asin(jepit(_d.y, -1, 1)), -0.8, 0.9),
        kepala,
        lirik,
        jongkok: W.jongkok,
        bicara: omong ? C.keras : 0,
        senter: W.senter
      });
    }
    penahan?.(dt);
    aturKamera(dt);
    perbaruiSenter(dt);
    C.langkah(dt, main);
    S.global.sentuh.value.set(W.x, W.z, 1, jepit(W.laju / 2));
    S.global.singkap.value = redam(S.global.singkap.value, C.sembunyiKini ? 0 : 1.3, 6, dt);
    for (const m of G.embun) {
      const u = m.userData;
      u.a += dt * u.v * 0.012;
      m.position.set(G.kam.position.x + Math.cos(u.a) * u.d, 0.7 + u.t, G.kam.position.z + Math.sin(u.a) * u.d);
      m.material.uniforms.kuat.value = 0.42 * (0.7 + 0.3 * Math.sin(waktu * 0.2 + u.a * 5));
    }
    // mata menyesuaikan gelap: senter mati + diam = bintang makin terang
    const gelapan = W.senter || keadaan !== 'main' ? 0 : W.laju < 0.2 ? 1 : 0.6,
      md = G.mood;
    pajanan = redam(
      pajanan,
      ((keadaan === 'pembuka' ? 0.86 : 1) * md.pajanan + (G.suasana === 'malam' ? gelapan * 5.2 : 0)) * kaliPajanan,
      W.senter ? 2.6 : 0.5,
      dt
    );
    G.terangBintang = redam(G.terangBintang ?? 1, (1 + gelapan * 0.9) * C.bonusBintang(), 0.5, dt);
    G.langit.bintang.material.uniforms.kuat.value = G.terangBintang * md.bintang * (G.redupBintang ?? 1);
    if (kabutKini !== kabutTuju) {
      kabutKini = redam(kabutKini, kabutTuju, lajuKabut * 1.6, dt);
      if (Math.abs(kabutKini - kabutTuju) < 1e-5) kabutKini = kabutTuju;
      G.adegan.fog.density = kabutKini;
    }
    // kamera berpindah jauh (ganti adegan): saring ulang saat itu juga
    if ((tSaring -= dt) < 0 || kamSaring.distanceToSquared(G.kam.position) > 9) {
      tSaring = 0.35;
      kamSaring.copy(G.kam.position);
      saring();
    }
    if (gelapKini !== gelapTuju) {
      const s = dt * lajuGelap;
      gelapKini = gelapKini < gelapTuju ? Math.min(gelapTuju, gelapKini + s) : Math.max(gelapTuju, gelapKini - s);
    }
    const g2 = gelapKini * gelapKini * (3 - 2 * gelapKini);
    const u = G.layar.akhir.uniforms;
    u.gelap.value = g2;
    u.pajanan.value = pajanan;
    u.terang.value = atur.terang;
    u.waktu.value = waktu % 100;
    u.cekam.value = keadaan === 'main' || keadaan === 'film' ? C.pemburu.cekam : 0;
    A.perbarui(
      dt,
      K.film ? G.kam.position.x : W.x,
      1.6,
      K.film ? G.kam.position.z : W.z,
      K.film ? G.kam.rotation.y : K.yaw
    );
  }
  let akhir = 0;
  function putar(t) {
    requestAnimationFrame(putar);
    if (S.uji || !G.layar || keadaan === 'muat' || keadaan === 'x') {
      akhir = t;
      return;
    }
    if (t - akhir < jarakGambar()) return;
    const ms = Math.min(250, t - akhir);
    akhir = t;
    if (keadaan === 'jeda' || document.hidden) return;
    langkah(Math.min(0.05, ms / 1000));
    G.layar.lukis(G.adegan, G.kam);
    if (keadaan === 'main') jagaLancar(ms);
  }

  // Saat halaman diperbarui di tengah permainan, kembali ke tempat semula.
  try {
    const h = window.claude?.hot;
    h?.snapshot?.(() =>
      (keadaan === 'main' || keadaan === 'jeda') && !C.puncak ? { ronda: JSON.parse(JSON.stringify(posisi())) } : {}
    );
    h?.ready?.(d => {
      if (sahkah(d?.ronda)) {
        dariHot = d.ronda;
        if (keadaan === 'judul') {
          mulaiMain(dariHot);
          dariHot = null;
        }
      }
    });
  } catch {}

  // Pegangan untuk file cerita.
  const mesin = (S.mesin = {
    G,
    W,
    K,
    M,
    atur,
    get keadaan() {
      return keadaan;
    },
    lewati: null,
    nomor: () => nomorAdegan,
    lebar: () => lebar,
    tinggi: () => tinggi,
    adegan,
    berlaku,
    jeda: jedaAdegan,
    potret,
    lapis,
    tirai,
    film,
    masukFilm,
    main,
    kata,
    teks,
    kabar,
    tulisan,
    pilih,
    tahan,
    lingkar,
    tujuan,
    ajakan,
    getar,
    suasana,
    kabut,
    pajananKali: v => (kaliPajanan = v),
    gelapkan() {
      suasana('malam');
      G.kunciCahaya = null;
    },
    gantiSenter,
    taruhWayan,
    sorot,
    lantai,
    dorongKeluar,
    bukaPanel,
    simpanRonda,
    pembukaMalam,
    keJudul,
    kembali,
    henti,
    lanjut,
    simpan,
    hapusSimpanan: () => simpan.hapus('ronda'),
    lancar: () => Math.round(fps),
    susunKunang,
    // dipanggil setelah warga atau semak berpindah tempat
    segarkanTitik() {
      titik = C.titik();
      dekat = null;
    }
  });
  C.pasang(mesin);
  S.hp.pasang(mesin);
  // Dipakai saat menguji.
  Object.assign(S, {
    G,
    W,
    K,
    M,
    atur,
    langkah,
    mulaiMain,
    mulaiCerita,
    pembukaMalam,
    tampilJudul,
    bukaPanel,
    sorot,
    lantai,
    dorongKeluar,
    ukurLayar,
    keadaan: () => keadaan,
    titik: () => titik
  });
  S.hp
    .tungguMiring()
    .then(() => {
      tampilKartu(0);
      return muat();
    })
    .then(() => G.layar && tungguKartu())
    .then(() => {
      if (!G.layar) return;
      tutupMuat();
      dariHot ? mulaiMain(dariHot) : tampilJudul();
      dariHot = null;
    })
    .catch(e => {
      console.error(e);
      $('muat-teks').textContent = 'Ada yang salah saat memuat';
      const g = $('muat-galat');
      g.hidden = false;
      g.textContent = 'Muat ulang halaman ini. Kalau masih sama, pilih browser lain. Pesan: ' + (e?.message || e);
    });
  requestAnimationFrame(putar);
})();
