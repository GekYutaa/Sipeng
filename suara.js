/* =====================================================================
   SIPENG (versi demo) — suara.js
   Bunyi alam, gamelan, dan leak dibuat dari hitungan gelombang.
   Suara orang dibaca dari folder suara/ (lihat naskah.js).
   ===================================================================== */
'use strict';
(() => {
  const S = SIPENG,
    { acak, jepit, halus } = S,
    PI2 = Math.PI * 2,
    R = 32000; // 32.000 sampel per detik
  const B = {},
    r = acak(4711),
    rnd = (a, b) => a + r() * (b - a);
  const baru = d => new Float32Array(Math.ceil(d * R));

  // ---------- alat bunyi ----------
  // Saringan lolos-pita sederhana (biquad)
  const pita = (x, f, q) => {
    const w = (PI2 * f) / R,
      a = Math.sin(w) / (2 * q),
      c = Math.cos(w),
      n = 1 + a;
    let x1 = 0,
      x2 = 0,
      y1 = 0,
      y2 = 0;
    const y = new Float32Array(x.length);
    for (let i = 0; i < x.length; i++) {
      const v = (a * x[i] - a * x2 + 2 * c * y1 - (1 - a) * y2) / n;
      x2 = x1;
      x1 = x[i];
      y2 = y1;
      y1 = v;
      y[i] = v;
    }
    return y;
  };
  const rendah = (x, f) => {
    const k = 1 - Math.exp((-PI2 * f) / R);
    let a = 0,
      b = 0;
    const y = new Float32Array(x.length);
    for (let i = 0; i < x.length; i++) {
      a += (x[i] - a) * k;
      b += (a - b) * k;
      y[i] = b;
    }
    return y;
  };
  const desis = d => {
    const x = baru(d);
    for (let i = 0; i < x.length; i++) x[i] = r() * 2 - 1;
    return x;
  };
  const campurkan = (ke, dari, t, g = 1) => {
    const o = Math.round(t * R);
    for (let i = 0; i < dari.length && o + i < ke.length; i++) if (o + i >= 0) ke[o + i] += dari[i] * g;
    return ke;
  };
  const rata = (x, puncak = 0.9) => {
    let m = 0;
    for (const v of x) m = Math.max(m, Math.abs(v));
    m = m ? puncak / m : 1;
    for (let i = 0; i < x.length; i++) x[i] *= m;
    return x;
  };
  // Benda dipukul: kumpulan nada yang masing-masing padam sendiri. [frekuensi, kuat, lama]
  const pukul = (d, nada, klik = 0, fk = 2500) => {
    const x = baru(d);
    for (const [f, g, t] of nada) {
      // osilator putar: jauh lebih cepat daripada menghitung sin tiap sampel
      const w = (PI2 * f) / R,
        q = Math.exp(-1 / (t * R)),
        c = Math.cos(w) * q,
        s = Math.sin(w) * q,
        p = rnd(0, 0.4),
        n = Math.min(x.length, Math.ceil(t * 8 * R));
      let a = Math.cos(p) * g,
        b = Math.sin(p) * g;
      for (let i = 0; i < n; i++) {
        x[i] += i < 36 ? (b * i) / 36 : b;
        const h = a * c - b * s;
        b = a * s + b * c;
        a = h;
      }
    }
    if (klik) {
      const k = pita(desis(0.03), fk, 0.8);
      for (let i = 0; i < k.length; i++) k[i] *= Math.exp(-i / R / 0.004) * klik * 3;
      campurkan(x, k, 0);
    }
    return x;
  };
  const sambung = (x, d) => {
    const n = Math.round(d * R),
      y = x.slice(0, x.length - n);
    for (let i = 0; i < n; i++) {
      const t = i / n;
      y[i] = x[i] * Math.sqrt(t) + x[x.length - n + i] * Math.sqrt(1 - t);
    }
    return y;
  }; // supaya bisa diulang tanpa jeda

  // ---------- daftar bunyi ----------
  const RESEP = {
    jangkrik1() {
      const d = 6.4,
        x = baru(d);
      let t = 0.1;
      while (t < d - 0.3) {
        const n = 3 + (r() < 0.3 ? 1 : 0),
          f = rnd(4550, 4680),
          g = rnd(0.7, 1);
        for (let k = 0; k < n; k++) {
          const m = Math.round(0.0165 * R),
            o = Math.round((t + k * 0.0275) * R);
          for (let i = 0; i < m && o + i < x.length; i++) {
            const s = i / m;
            x[o + i] += Math.sin((PI2 * (f - s * 160) * i) / R) * Math.sin(Math.PI * s) ** 2 * g * (0.7 + k * 0.15);
          }
        }
        t += rnd(0.42, 0.56);
      }
      return rata(x, 0.5);
    },
    jangkrik2() {
      const d = 5.2,
        x = baru(d);
      let t = 0.2;
      while (t < d - 0.4) {
        const f = rnd(3880, 3960),
          g = rnd(0.6, 1);
        for (let k = 0; k < 5; k++) {
          const m = Math.round(0.013 * R),
            o = Math.round((t + k * 0.021) * R);
          for (let i = 0; i < m && o + i < x.length; i++) {
            const s = i / m;
            x[o + i] += Math.sin((PI2 * f * i) / R) * Math.sin(Math.PI * s) ** 2 * g;
          }
        }
        t += rnd(0.78, 1.2);
      }
      return rata(x, 0.45);
    },
    jangkrik3() {
      const d = 7,
        x = baru(d + 0.5);
      for (let i = 0; i < x.length; i++) {
        const s = i / R,
          a = 0.5 + 0.5 * Math.sin(PI2 * 41 * s),
          n = 0.55 + 0.45 * Math.sin(PI2 * s * 0.31 + Math.sin(s * 0.9));
        x[i] = Math.sin(PI2 * 2960 * s + 0.6 * Math.sin(PI2 * 7 * s)) * a * a * n;
      }
      return rata(sambung(x, 0.5), 0.28);
    },
    kodok() {
      const d = 1.5,
        x = baru(d);
      for (const [t0, l, f] of [
        [0, 0.24, 620],
        [0.42, 0.26, 600],
        [0.86, 0.3, 580]
      ]) {
        const m = Math.round(l * R),
          o = Math.round(t0 * R);
        for (let i = 0; i < m; i++) {
          const s = i / R,
            e = Math.sin((Math.PI * i) / m) ** 0.6,
            p = Math.pow(0.5 + 0.5 * Math.sin(PI2 * 31 * s), 3);
          x[o + i] +=
            (Math.sin(PI2 * f * s + 1.8 * Math.sin(PI2 * f * 0.5 * s)) * 0.7 + Math.sin(PI2 * f * 2.02 * s) * 0.3) *
            e *
            p;
        }
      }
      return rata(x, 0.6);
    },
    tokek() {
      // "krrr... tok-kek, tok-kek, tok-kek"
      const x = baru(6.2);
      {
        const m = Math.round(0.75 * R);
        for (let i = 0; i < m; i++) {
          const s = i / R,
            p = Math.pow(0.5 + 0.5 * Math.sin(PI2 * (17 + s * 9) * s), 5);
          x[i] += Math.sin(PI2 * 410 * s + Math.sin(PI2 * 820 * s)) * p * 0.4 * Math.sin((Math.PI * i) / m);
        }
      }
      for (let k = 0; k < 6; k++) {
        const t = 1 + k * 0.82,
          g = 1 - k * 0.1,
          suku = (o, l, f0, f1, kasar, kuat) => {
            const m = Math.round(l * R),
              a = Math.round(o * R);
            let p = 0;
            for (let i = 0; i < m && a + i < x.length; i++) {
              const s = i / m,
                f = f0 + (f1 - f0) * s;
              p += (PI2 * f) / R;
              const e = Math.min(1, s * 14) * Math.pow(1 - s, 0.7);
              x[a + i] +=
                (Math.sin(p) +
                  0.55 * Math.sin(2 * p + 0.4) +
                  0.3 * Math.sin(3 * p) +
                  kasar * Math.sin(p * 0.5) * Math.sin(p * 2.03)) *
                e *
                kuat *
                g;
            }
          };
        suku(t, 0.1, 560, 430, 0.2, 0.8);
        suku(t + 0.2, 0.24, 820, 500 - k * 12, 0.75, 1);
      }
      return rata(x, 0.7);
    },
    gonggong() {
      const x = baru(1.5);
      for (const [t, l, f] of [
        [0, 0.16, 430],
        [0.33, 0.15, 440],
        [0.95, 0.19, 410]
      ]) {
        const m = Math.round(l * R),
          y = new Float32Array(m);
        let p = 0;
        for (let i = 0; i < m; i++) {
          const s = i / m,
            q = f * (1 + 0.28 * Math.sin(Math.PI * Math.min(1, s * 1.6))) * (1 - s * 0.22);
          p += q / R;
          const gg = 2 * (p % 1) - 1;
          y[i] = (gg * 0.8 + (r() * 2 - 1) * 0.5) * Math.min(1, s * 22) * Math.pow(1 - s, 0.8);
        }
        const a = pita(y, 880, 2.2),
          b = pita(y, 1650, 3),
          c = pita(y, 480, 1.6);
        for (let i = 0; i < m; i++) y[i] = a[i] * 1.2 + b[i] * 0.6 + c[i] * 0.8;
        campurkan(x, y, t);
      }
      return rata(x, 0.75);
    },
    lolong() {
      const d = 3.1,
        x = baru(d);
      let p = 0;
      for (let i = 0; i < x.length; i++) {
        const s = i / x.length,
          f =
            (330 + 210 * halus(0, 0.22, s) - 34 * halus(0.3, 0.72, s) - 120 * halus(0.74, 1, s)) *
            (1 + 0.012 * Math.sin((PI2 * 5.2 * i) / R) * halus(0.2, 0.5, s));
        p += (PI2 * f) / R;
        const e = halus(0, 0.1, s) * (1 - halus(0.72, 1, s));
        x[i] = (Math.sin(p) + 0.42 * Math.sin(2 * p) + 0.16 * Math.sin(3 * p) + 0.02 * (r() * 2 - 1)) * e;
      }
      return rata(x, 0.6);
    },
    angin() {
      const x = desis(9),
        y = rendah(x, 260),
        z = pita(x, 520, 0.6);
      for (let i = 0; i < x.length; i++) {
        const s = i / R;
        y[i] =
          y[i] * 3 * (0.55 + 0.45 * Math.sin(((PI2 * s) / 9) * 2 + 1)) +
          z[i] * 0.35 * Math.pow(0.5 + 0.5 * Math.sin(((PI2 * s) / 9) * 3), 2);
      }
      return rata(sambung(y, 1), 0.5);
    },
    daun() {
      const x = pita(desis(7), 3400, 0.5);
      for (let i = 0; i < x.length; i++) {
        const s = i / R;
        x[i] *= Math.pow(0.5 + 0.5 * Math.sin((PI2 * s) / 7 + 2 * Math.sin((PI2 * s) / 3.5)), 2);
      }
      return rata(sambung(x, 0.8), 0.35);
    },
    bambu() {
      const x = baru(1.6);
      for (const t of [0, 0.19, 0.27, 0.74])
        campurkan(
          x,
          pukul(
            0.5,
            [
              [rnd(560, 640), 1, 0.05],
              [rnd(1180, 1300), 0.5, 0.025],
              [rnd(2100, 2300), 0.2, 0.012]
            ],
            0.15
          ),
          t,
          rnd(0.4, 1)
        );
      return rata(x, 0.5);
    },
    derit() {
      const d = 1.3,
        x = baru(d);
      let p = 0;
      for (let i = 0; i < x.length; i++) {
        const s = i / x.length,
          f = 210 + 90 * Math.sin(s * 3.1) + 14 * Math.sin(s * 50);
        p += f / R;
        x[i] = (p % 1 < 0.12 ? 1 : -0.12) * Math.sin(Math.PI * s) * (0.5 + 0.5 * Math.sin(s * 31));
      }
      return rata(rendah(pita(x, 900, 1.2), 2400), 0.4);
    },
    kentongan() {
      return rata(
        pukul(
          1.1,
          [
            [322, 1, 0.16],
            [498, 0.7, 0.1],
            [781, 0.45, 0.06],
            [1190, 0.22, 0.035],
            [161, 0.35, 0.13]
          ],
          0.35,
          1800
        ),
        0.85
      );
    },
    ketuk() {
      return rata(
        pukul(
          0.45,
          [
            [138, 1, 0.055],
            [233, 0.8, 0.042],
            [402, 0.5, 0.025],
            [655, 0.3, 0.014]
          ],
          0.5,
          1300
        ),
        0.85
      );
    },
    klik() {
      const x = baru(0.09);
      campurkan(
        x,
        pukul(
          0.03,
          [
            [2900, 0.7, 0.0025],
            [1500, 0.5, 0.003]
          ],
          0.8,
          4200
        ),
        0
      );
      campurkan(
        x,
        pukul(
          0.04,
          [
            [2200, 0.6, 0.003],
            [900, 0.4, 0.004]
          ],
          0.5,
          3200
        ),
        0.032,
        0.7
      );
      return rata(x, 0.6);
    },
    gong() {
      const x = pukul(
        9,
        [
          [62.5, 1, 3.6],
          [64.2, 0.8, 3.4],
          [125.6, 0.42, 2],
          [151, 0.2, 1.4],
          [188, 0.26, 1.3],
          [252, 0.16, 0.9],
          [331, 0.09, 0.6],
          [417, 0.05, 0.4]
        ],
        0.04,
        400
      );
      for (let i = 0; i < Math.min(x.length, R * 0.05); i++) x[i] *= i / (R * 0.05);
      return rata(x, 0.9);
    },
    semak() {
      const x = pita(desis(0.55), 3800, 0.6);
      for (let i = 0; i < x.length; i++) {
        const s = i / x.length;
        x[i] *= Math.sin(Math.PI * s) ** 0.6 * (0.35 + 0.65 * Math.abs(Math.sin(s * 23 + Math.sin(s * 61))));
      }
      return rata(x, 0.5);
    },
    jantung() {
      const x = baru(0.9),
        y = pukul(0.3, [
          [52, 1, 0.06],
          [78, 0.5, 0.04]
        ]);
      campurkan(x, y, 0);
      campurkan(x, y, 0.27, 0.7);
      return rata(x, 0.9);
    },
    napas() {
      const x = baru(1.25),
        a = pita(desis(0.42), 1500, 0.9),
        b = pita(desis(0.55), 900, 0.8);
      for (let i = 0; i < a.length; i++) a[i] *= Math.sin((Math.PI * i) / a.length) ** 1.4;
      for (let i = 0; i < b.length; i++) b[i] *= Math.sin((Math.PI * i) / b.length) ** 1.2 * 1.3;
      campurkan(x, a, 0);
      campurkan(x, b, 0.55);
      return rata(x, 0.4);
    },
    desing() {
      const d = 4,
        x = baru(d);
      for (let i = 0; i < x.length; i++) {
        const s = i / R;
        for (const [f, g] of [
          [73, 1],
          [77.6, 0.8],
          [109.5, 0.4],
          [116, 0.35]
        ])
          x[i] += Math.sin(PI2 * f * s + 0.8 * Math.sin(PI2 * 0.7 * s)) * g;
      }
      const n = pita(desis(d), 260, 3);
      for (let i = 0; i < x.length; i++) {
        const s = i / x.length;
        x[i] = (x[i] * 0.4 + n[i] * 2.2) * halus(0, 0.42, s) * (1 - halus(0.6, 1, s));
      }
      return rata(x, 0.8);
    }
  };
  // Langkah: 4 variasi untuk tiap jenis pijakan
  const PIJAK = {
    batu: [2100, 1.1, 0.016, 700, 0.05, 0.5],
    tanah: [900, 0.8, 0.022, 320, 0.06, 0.8],
    rumput: [2600, 0.5, 0.07, 420, 0.05, 0.35],
    kayu: [600, 1.4, 0.03, 180, 0.07, 1]
  };
  for (const n in PIJAK)
    for (let v = 0; v < 4; v++)
      RESEP['pijak_' + n + v] = () => {
        const [f, q, l, fb, lb, gb] = PIJAK[n],
          x = baru(0.26),
          a = pita(desis(0.2), f * rnd(0.85, 1.15), q),
          b = rendah(desis(0.2), fb);
        for (let i = 0; i < a.length; i++) {
          const s = i / R;
          a[i] *= Math.exp(-s / l) * Math.min(1, s * 700);
          b[i] *= Math.exp(-s / lb) * Math.min(1, s * 400) * 6 * gb;
        }
        campurkan(x, a, 0);
        campurkan(x, b, 0);
        const c = pita(desis(0.09), f * 1.5, 0.7);
        for (let i = 0; i < c.length; i++) c[i] *= Math.sin((Math.PI * i) / c.length) * 0.4;
        campurkan(x, c, 0.055 + rnd(0, 0.02));
        if (n === 'batu') campurkan(x, pukul(0.05, [[1700, 0.3, 0.004]], 0.3, 3600), 0.012, 0.5);
        return rata(x, 0.7);
      };
  // Gender: bilah perunggu berpasangan yang sengaja sedikit sumbang ("ngumbang-ngisep")
  const PELOG = [0, 136, 284, 678, 800, 1200, 1336, 1484, 1878];
  PELOG.forEach((c, i) => {
    RESEP['nada' + i] = () => {
      const f = 277 * Math.pow(2, c / 1200),
        x = baru(4.2);
      for (const [k, g] of [
        [1, 1],
        [1 + 6.4 / f, 0.85]
      ])
        campurkan(
          x,
          pukul(
            4.2,
            [
              [f * k, 1, 1.5],
              [f * k * 2.71, 0.22, 0.5],
              [f * k * 5.2, 0.08, 0.16],
              [f * k * 2, 0.1, 0.9]
            ],
            0.02,
            2200
          ),
          0,
          g
        );
      for (let i2 = x.length - 3000, n = 0; i2 < x.length; i2++, n++) x[i2] *= 1 - n / 3000;
      return rata(x, 0.6);
    };
  });

  // ---------- gamelan pawai, genta, leak, dan pagi ----------
  const perunggu = (f, d, g = 1) =>
    pukul(
      d * 3,
      [
        [f, g, d],
        [f * 1.004, g * 0.6, d * 0.9],
        [f * 2.02, g * 0.34, d * 0.4],
        [f * 3.1, g * 0.2, d * 0.2],
        [f * 4.62, g * 0.1, d * 0.1]
      ],
      0.12 * g,
      f * 4
    );
  Object.assign(RESEP, {
    // Baleganjur: gong, kempur, kendang, reyong, dan ceng-ceng yang saling mengisi.
    baleganjur() {
      const k = 60 / 148, // satu ketukan
        n = 16,
        ekor = 2.2,
        x = baru(k * n + ekor);
      const gong = RESEP.gong(),
        kempur = perunggu(118, 0.7),
        kempli = perunggu(476, 0.09),
        rey = [554, 612, 830, 902].map(f => perunggu(f, 0.16)),
        dag = pukul(
          0.5,
          [
            [92, 1, 0.09],
            [141, 0.5, 0.05]
          ],
          0.3,
          900
        ),
        dut = pukul(
          0.3,
          [
            [214, 1, 0.05],
            [342, 0.5, 0.03]
          ],
          0.4,
          1500
        );
      for (const b of [0, 8]) campurkan(x, gong, b * k, b ? 0.55 : 0.85);
      for (const b of [5, 7, 13, 15]) campurkan(x, kempur, b * k, 0.5);
      for (let b = 0; b < n; b++) campurkan(x, kempli, b * k, 0.22);
      const pola = [0, 2, 1, 3, 2, 1, 3, 0, 1, 2, 3, 1, 2, 0, 1, 3];
      for (let i = 0; i < n * 4; i++) {
        const t = (i * k) / 4;
        campurkan(x, rey[pola[(i + ((i / 16) | 0) * 3) % 16]], t, 0.15 + (i % 4 === 0 ? 0.07 : 0));
        // ceng-ceng: berisik logam yang rapat
        const kuat = [1, 0.35, 0.7, 0.85, 0.3, 0.9, 0.55, 0.8][i % 8],
          c = pita(desis(0.09), i % 2 ? 6200 : 5200, 0.7);
        for (let q = 0; q < c.length; q++) c[q] *= Math.exp(-q / R / (i % 8 === 0 ? 0.04 : 0.018));
        campurkan(x, c, t, kuat * 0.55);
      }
      for (const [b, d] of [
        [0, 0],
        [1.5, 1],
        [2, 0],
        [2.5, 1],
        [3, 1],
        [3.5, 1],
        [4, 0],
        [5, 0],
        [5.25, 1],
        [5.5, 1],
        [6, 0],
        [7, 1],
        [7.5, 1],
        [8, 0],
        [9, 1],
        [9.5, 0],
        [10, 1],
        [10.5, 1],
        [11, 0],
        [12, 0],
        [12.5, 0],
        [13, 1],
        [13.5, 0],
        [14, 1],
        [14.25, 1],
        [14.5, 1],
        [14.75, 1],
        [15, 0],
        [15.5, 1]
      ])
        campurkan(x, d ? dut : dag, b * k, d ? 0.4 : 0.62);
      // ekor bunyi dilipat ke awal supaya bisa diulang tanpa jeda
      const m = Math.round(k * n * R),
        y = x.slice(0, m);
      for (let i = m; i < x.length; i++) y[i - m] += x[i];
      for (let i = 0; i < y.length; i++) y[i] = Math.tanh(y[i] * 0.9);
      return rata(y, 0.8);
    },
    genta() {
      const x = baru(4.6),
        g = pukul(
          3,
          [
            [1244, 1, 0.75],
            [1251, 0.7, 0.7],
            [2510, 0.5, 0.42],
            [3790, 0.32, 0.26],
            [5320, 0.16, 0.14],
            [622, 0.2, 0.5]
          ],
          0.05,
          5200
        );
      for (let i = 0; i < 9; i++) campurkan(x, g, i * 0.33 + (i % 2) * 0.02, i % 2 ? 0.55 : 0.8);
      return rata(x, 0.5);
    },
    jerit() {
      const d = 1.9,
        x = baru(d);
      let p = 0,
        q = 0;
      for (let i = 0; i < x.length; i++) {
        const s = i / x.length,
          t = i / R,
          f =
            520 + 760 * halus(0, 0.16, s) - 620 * halus(0.35, 1, s) + 60 * Math.sin(t * 61) + 40 * Math.sin(t * 173);
        p += f / R;
        q += (f * 0.502) / R;
        const a = 2 * (p % 1) - 1,
          b = 2 * (q % 1) - 1;
        x[i] = (a * 0.6 + b * 0.5 + (r() * 2 - 1) * 0.55) * halus(0, 0.05, s) * (1 - halus(0.55, 1, s));
      }
      const a = pita(x, 1450, 1.6),
        b = pita(x, 2700, 2.4),
        c = pita(x, 620, 1.4);
      for (let i = 0; i < x.length; i++) x[i] = Math.tanh((a[i] * 1.6 + b[i] * 1.1 + c[i] * 1.2) * 1.7);
      return rata(x, 0.85);
    },
    geram() {
      const d = 2.6,
        x = baru(d);
      let p = 0;
      for (let i = 0; i < x.length; i++) {
        const s = i / x.length,
          t = i / R,
          f = 47 + 11 * Math.sin(t * 5) + 5 * Math.sin(t * 23);
        p += f / R;
        const k = p % 1;
        x[i] = ((k < 0.3 ? 1 - k * 5 : -0.2) + (r() * 2 - 1) * 0.6) * Math.sin(Math.PI * s) ** 0.7;
      }
      const a = pita(x, 340, 1.8),
        b = pita(x, 980, 2.5);
      for (let i = 0; i < x.length; i++) x[i] = a[i] * 1.5 + b[i] * 0.6;
      return rata(x, 0.8);
    },
    bisik() {
      const x = baru(2.4);
      for (let k = 0; k < 9; k++) {
        const l = rnd(0.08, 0.22),
          y = pita(desis(l), rnd(1500, 3800), 1.6);
        for (let i = 0; i < y.length; i++) y[i] *= Math.sin((Math.PI * i) / y.length) ** 1.5;
        campurkan(x, y, 0.1 + k * 0.23 + rnd(0, 0.06), rnd(0.4, 1));
      }
      return rata(x, 0.5);
    },
    dentum() {
      const x = pukul(
          2.4,
          [
            [38, 1, 0.55],
            [57, 0.6, 0.32],
            [91, 0.25, 0.14]
          ],
          0.2,
          300
        ),
        y = rendah(desis(0.6), 200);
      for (let i = 0; i < y.length; i++) y[i] *= Math.exp(-i / R / 0.12) * 4;
      return rata(campurkan(x, y, 0), 0.95);
    },
    tangis() {
      const x = baru(3.6);
      for (const [t, l, f] of [
        [0, 0.5, 455],
        [0.62, 0.22, 470],
        [0.9, 0.2, 462],
        [1.17, 0.62, 440],
        [2.2, 0.2, 480],
        [2.46, 0.72, 430]
      ]) {
        const y = baru(l);
        let p = 0;
        for (let i = 0; i < y.length; i++) {
          const s = i / y.length,
            q = f * (1 + 0.07 * Math.sin(Math.PI * s) - 0.12 * s) * (1 + 0.014 * Math.sin((PI2 * 6.4 * i) / R));
          p += q / R;
          y[i] = ((2 * (p % 1) - 1) * 0.6 + (r() * 2 - 1) * 0.25) * Math.sin(Math.PI * s) ** 0.8;
        }
        const a = pita(y, 860, 3),
          b = pita(y, 1420, 4);
        for (let i = 0; i < y.length; i++) y[i] = a[i] + b[i] * 0.5;
        campurkan(x, y, t);
      }
      return rata(x, 0.6);
    },
    // Ayam kaget: "petok, petok, petooook".
    ayam() {
      const x = baru(1.5);
      for (const [t, l, f0, f1, g] of [
        [0, 0.07, 520, 610, 0.7],
        [0.17, 0.07, 540, 640, 0.8],
        [0.33, 0.08, 560, 660, 0.85],
        [0.52, 0.46, 560, 830, 1]
      ]) {
        const y = baru(l);
        let p = 0;
        for (let i = 0; i < y.length; i++) {
          const s = i / y.length;
          p += (f0 + (f1 - f0) * Math.sin(s * 2.4)) / R;
          y[i] = ((2 * (p % 1) - 1) * 0.75 + (r() * 2 - 1) * 0.3) * Math.min(1, s * 18) * Math.pow(1 - s, 0.7);
        }
        const a = pita(y, 1050, 1.8),
          b = pita(y, 2100, 2.4);
        for (let i = 0; i < y.length; i++) y[i] = a[i] + b[i] * 0.6;
        campurkan(x, y, t, g);
      }
      return rata(x, 0.6);
    },
    // Cekikikan anak kecil yang sedang bersembunyi.
    tawa() {
      const x = baru(1.35);
      let t = 0.02;
      for (let k = 0; k < 7; k++) {
        const l = 0.075 + k * 0.004,
          y = baru(l + 0.05),
          f = 560 - k * 19 + (k & 1 ? 26 : 0);
        let p = 0;
        for (let i = 0; i < y.length; i++) {
          const s = i / y.length;
          p += (f * (1 + 0.16 * (1 - s))) / R;
          const g = Math.sin(PI2 * p) + 0.5 * Math.sin(PI2 * 2 * p) + 0.24 * Math.sin(PI2 * 3 * p);
          y[i] = (g * 0.6 + (r() * 2 - 1) * 0.42) * Math.sin(Math.PI * Math.min(1, s * 1.25)) ** 1.2;
        }
        const a = pita(y, 1250, 1.3),
          b = pita(y, 3100, 2);
        for (let i = 0; i < y.length; i++) y[i] = y[i] * 0.35 + a[i] * 0.9 + b[i] * 0.4;
        campurkan(x, y, t, 1 - k * 0.09);
        t += 0.135 + k * 0.007;
      }
      return rata(x, 0.5);
    },
    // Satu gonggongan pendek.
    guk() {
      const y = baru(0.19);
      let p = 0;
      for (let i = 0; i < y.length; i++) {
        const s = i / y.length;
        p += (440 * (1 + 0.28 * Math.sin(Math.PI * Math.min(1, s * 1.6))) * (1 - s * 0.24)) / R;
        y[i] = ((2 * (p % 1) - 1) * 0.8 + (r() * 2 - 1) * 0.5) * Math.min(1, s * 22) * Math.pow(1 - s, 0.8);
      }
      const x = baru(0.32),
        a = pita(y, 880, 2.2),
        b = pita(y, 1650, 3),
        c = pita(y, 480, 1.6);
      for (let i = 0; i < y.length; i++) y[i] = a[i] * 1.2 + b[i] * 0.6 + c[i] * 0.8;
      return rata(campurkan(x, y, 0), 0.75);
    },
    sorai() {
      const d = 7,
        x = baru(d);
      for (let k = 0; k < 16; k++) {
        const l = rnd(0.7, 1.8),
          y = baru(l),
          f0 = rnd(170, 430);
        let p = 0;
        for (let i = 0; i < y.length; i++) {
          const s = i / y.length;
          p += (f0 * (1 + 0.3 * Math.sin(s * 2.6) + 0.02 * Math.sin(i * 0.0013))) / R;
          y[i] = ((2 * (p % 1) - 1) * 0.6 + (r() * 2 - 1) * 0.5) * Math.sin(Math.PI * s);
        }
        campurkan(x, pita(y, rnd(700, 1300), 1.6), rnd(0, d - l), rnd(0.4, 1));
      }
      const n = pita(desis(d), 1000, 0.6);
      for (let i = 0; i < x.length; i++) x[i] = x[i] * 0.8 + n[i] * 0.35;
      return rata(sambung(x, 1), 0.5);
    }
  });

  // ---------- pemutar ----------
  const A = (S.suara = { siap: false, volume: 0.8, senyap: 0 });
  // Bunyi yang tersimpan di bunyi.js tinggal dibuka (ADPCM 4 bit), sisanya dihitung.
  const LANGKAH = [7, 8, 9, 10, 11, 12, 13, 14, 16, 17, 19, 21, 23, 25, 28, 31, 34, 37, 41, 45, 50, 55, 60, 66];
  while (LANGKAH.length < 89) LANGKAH.push(0);
  [
    73, 80, 88, 97, 107, 118, 130, 143, 157, 173, 190, 209, 230, 253, 279, 307, 337, 371, 408, 449, 494, 544, 598,
    658, 724, 796, 876, 963, 1060, 1166, 1282, 1411, 1552, 1707, 1878, 2066, 2272, 2499, 2749, 3024, 3327, 3660, 4026,
    4428, 4871, 5358, 5894, 6484, 7132, 7845, 8630, 9493, 10442, 11487, 12635, 13899, 15289, 16818, 18500, 20350,
    22385, 24623, 27086, 29794, 32767
  ].forEach((v, i) => (LANGKAH[24 + i] = v));
  const GESER = [-1, -1, -1, -1, 2, 4, 6, 8];
  function bukaBunyi({ k, n, d }) {
    const b = atob(d),
      m = Math.floor(n / k),
      x = new Float32Array(m + 16);
    let p = 0,
      i = 0;
    for (let q = 0; q < m; q++) {
      const v = (b.charCodeAt(q >> 1) >> (q & 1 ? 4 : 0)) & 15,
        t = LANGKAH[i];
      let e = t >> 3;
      if (v & 4) e += t;
      if (v & 2) e += t >> 1;
      if (v & 1) e += t >> 2;
      p = v & 8 ? Math.max(-32768, p - e) : Math.min(32767, p + e);
      i = Math.max(0, Math.min(88, i + GESER[v & 7]));
      x[q + 8] = p / 32000;
    }
    // naikkan lagi ke 32.000 sampel per detik (sinc 8 titik)
    const y = new Float32Array(n),
      w = new Float32Array(k * 8);
    for (let f = 1; f < k; f++) {
      let j = 0;
      for (let a = 0; a < 8; a++) {
        const z = a - 3 - f / k,
          h = (Math.sin(Math.PI * z) / (Math.PI * z)) * (0.5 + 0.5 * Math.cos((Math.PI * z) / 4.4));
        w[f * 8 + a] = h;
        j += h;
      }
      for (let a = 0; a < 8; a++) w[f * 8 + a] /= j;
    }
    for (let q = 0, o = 5, u = 0; q < m; q++, o++) {
      const a = x[o],
        b2 = x[o + 1],
        c = x[o + 2],
        e = x[o + 3],
        f = x[o + 4],
        g = x[o + 5],
        h = x[o + 6],
        l = x[o + 7];
      y[u++] = e;
      for (let j = 8; j < k * 8; j += 8)
        y[u++] =
          a * w[j] +
          b2 * w[j + 1] +
          c * w[j + 2] +
          e * w[j + 3] +
          f * w[j + 4] +
          g * w[j + 5] +
          h * w[j + 6] +
          l * w[j + 7];
    }
    return y;
  }
  A.langkah = () => {
    const k = Object.keys(RESEP),
      g = [];
    for (let i = 0; i < k.length; i += 5)
      g.push(() => k.slice(i, i + 5).forEach(n => (B[n] = S.BUNYI?.[n] ? bukaBunyi(S.BUNYI[n]) : RESEP[n]())));
    return g;
  };
  A.mentah = B;
  A.laju = R;

  const KERAS = [0.36, 0.28, 0.1, 0.25]; // kerasnya tiap jangkrik
  let dijeda = false; // dihentikan sengaja oleh menu jeda
  A.nyalakan = () => {
    dijeda = false;
    if (A.k) {
      A.k.resume?.();
      return;
    }
    const K = window.AudioContext || window.webkitAudioContext;
    if (!K) return;
    // iPhone: anggap seperti pemutar musik, supaya tetap berbunyi walau HP dalam mode senyap.
    // Browser lain tidak punya audioSession, dan di dalam bingkai situs lain bisa ditolak.
    try {
      if (navigator.audioSession) navigator.audioSession.type = 'playback';
    } catch {}
    try {
      A.k = new K({ latencyHint: 'interactive' });
    } catch {
      return;
    }
    const k = A.k;
    k.resume?.();
    A.buf = {};
    for (const n in B) {
      const b = k.createBuffer(1, B[n].length, R);
      b.copyToChannel ? b.copyToChannel(B[n], 0) : b.getChannelData(0).set(B[n]);
      A.buf[n] = b;
    }
    const N = (v, ke) => {
        const g = k.createGain();
        g.gain.value = v;
        g.connect(ke);
        return g;
      },
      komp = k.createDynamicsCompressor();
    komp.threshold.value = -14;
    komp.ratio.value = 4;
    komp.connect(k.destination);
    A.utama = N(A.volume, komp);
    // gema malam di ruang terbuka
    const ir = k.createBuffer(2, k.sampleRate * 2.8, k.sampleRate);
    for (let c = 0; c < 2; c++) {
      const d = ir.getChannelData(c);
      let l = 0;
      for (let i = 0; i < d.length; i++) {
        const t = i / k.sampleRate;
        l += (r() * 2 - 1 - l) * (0.5 - 0.4 * Math.min(1, t));
        d[i] = l * Math.exp(-t * 2.3) * Math.min(1, t * 60);
      }
      for (const [t, g] of [
        [0.11, 0.5],
        [0.23, 0.35],
        [0.37, 0.22]
      ])
        d[Math.round((t + c * 0.013) * k.sampleRate)] += g;
    }
    const kv = k.createConvolver();
    kv.buffer = ir;
    const kg = N(0.9, A.utama);
    kv.connect(kg);
    A.gema = kv;
    A.alam = N(1, A.utama);
    A.efek = N(1, A.utama);
    A.musik = N(0.8, A.utama);
    A.jalurKata = N(1, A.utama);
    A.ukur = k.createAnalyser();
    A.ukur.fftSize = 512;
    A.jalurKata.connect(A.ukur);
    A.siap = true;
    // lapisan alam yang terus berbunyi
    const ulang = (n, v, ke) => {
      const s = k.createBufferSource();
      s.buffer = A.buf[n];
      s.loop = true;
      const g = N(v, ke);
      s.connect(g);
      s.start(0, Math.random() * s.buffer.duration);
      return g;
    };
    A.lapisAngin = ulang('angin', 0.17, A.alam);
    A.lapisDaun = ulang('daun', 0.04, A.alam);
    A.serangga = N(1, A.alam);
    A.jk = ['jangkrik1', 'jangkrik2', 'jangkrik3', 'jangkrik1'].map((n, i) => {
      const p = k.createPanner();
      p.panningModel = 'equalpower';
      p.distanceModel = 'inverse';
      p.refDistance = 5;
      p.rolloffFactor = 0.8;
      p.connect(A.serangga);
      const g = ulang(n, KERAS[i], p);
      return { p, g, x: 1e6, z: 0 };
    });
  };
  const taruh = (p, x, y, z) => {
    if (p.positionX) {
      p.positionX.value = x;
      p.positionY.value = y;
      p.positionZ.value = z;
    } else p.setPosition(x, y, z);
  };

  // o: { v, laju, di: {x,y,z}, gema, tunda, jalur }
  A.bunyi = (n, o = {}) => {
    if (!A.siap || !A.buf[n]) return;
    const k = A.k,
      s = k.createBufferSource(),
      g = k.createGain();
    s.buffer = A.buf[n];
    s.playbackRate.value = o.laju || 1;
    g.gain.value = o.v ?? 1;
    s.connect(g);
    let u = g;
    if (o.di) {
      const p = k.createPanner();
      p.panningModel = 'equalpower';
      p.distanceModel = 'inverse';
      p.refDistance = o.dekat || 4;
      p.rolloffFactor = 1;
      taruh(p, o.di.x, o.di.y ?? 1.5, o.di.z);
      g.connect(p);
      u = p;
    }
    u.connect(o.jalur || A.efek);
    if (o.gema) {
      const w = k.createGain();
      w.gain.value = o.gema;
      u.connect(w);
      w.connect(A.gema);
    }
    s.start(k.currentTime + (o.tunda || 0));
    return s;
  };
  // Bunyi yang terus berulang: geraman dan gamelan. Kembaliannya bisa diatur dan dihentikan.
  A.ulang = (n, o = {}) => {
    const diam = { v() {}, pindah() {}, henti() {} };
    if (!A.siap || !A.buf[n]) return diam;
    const k = A.k,
      s = k.createBufferSource(),
      g = k.createGain();
    s.buffer = A.buf[n];
    s.loop = true;
    s.playbackRate.value = o.laju || 1;
    g.gain.value = 0;
    g.gain.setTargetAtTime(o.v ?? 1, k.currentTime, o.muncul ?? 0.4);
    s.connect(g);
    let u = g,
      p = null;
    if (o.di) {
      p = k.createPanner();
      p.panningModel = 'equalpower';
      p.distanceModel = 'inverse';
      p.refDistance = o.dekat || 3;
      p.rolloffFactor = o.susut ?? 1.2;
      taruh(p, o.di.x, o.di.y ?? 1.2, o.di.z);
      g.connect(p);
      u = p;
    }
    u.connect(o.jalur || A.efek);
    if (o.gema) {
      const w = k.createGain();
      w.gain.value = o.gema;
      u.connect(w);
      w.connect(A.gema);
    }
    s.start(0, Math.random() * s.buffer.duration * (o.acak === false ? 0 : 1));
    return {
      v: (v, t = 0.3) => g.gain.setTargetAtTime(v, k.currentTime, t),
      pindah: d => p && taruh(p, d.x, d.y ?? 1.2, d.z),
      henti: (t = 0.3) => {
        g.gain.setTargetAtTime(0, k.currentTime, t);
        try {
          s.stop(k.currentTime + t * 6);
        } catch {}
      }
    };
  };
  A.langkahKaki = (jenis, lari, pelan) =>
    A.bunyi('pijak_' + jenis + ((Math.random() * 4) | 0), {
      v: (lari ? 0.56 : 0.32) * (pelan ? 0.4 : 1),
      laju: 0.9 + Math.random() * 0.2
    });
  A.kentongan = (n, di) => {
    for (let i = 0; i < n; i++)
      A.bunyi('kentongan', {
        di,
        dekat: 9,
        v: 0.95,
        gema: 0.5,
        tunda: i * 0.62,
        laju: 1 + (Math.random() - 0.5) * 0.02
      });
  };
  // Serangga mendadak diam: tanda ada yang tidak beres.
  A.banyakSerangga = 1;
  A.aturSerangga = (v, t = 0.8) => {
    A.banyakSerangga = v;
    if (!A.siap) return;
    A.serangga.gain.cancelScheduledValues(A.k.currentTime);
    A.serangga.gain.setTargetAtTime(v, A.k.currentTime, t);
  };
  A.hening = (d = 3, turun = 0.12) => {
    if (!A.siap) return;
    const g = A.serangga.gain,
      t = A.k.currentTime;
    g.cancelScheduledValues(t);
    g.setTargetAtTime(0, t, turun);
    g.setTargetAtTime(A.banyakSerangga, t + d, 1.2);
    A.lapisDaun.gain.setTargetAtTime(0.0, t, turun);
    A.lapisDaun.gain.setTargetAtTime(0.04, t + d, 1.4);
  };
  A.aturVolume = v => {
    A.volume = v;
    if (A.utama) A.utama.gain.setTargetAtTime(v, A.k.currentTime, 0.05);
  };
  A.jeda = y => {
    if (y !== dijeda) A.jedaKata?.(y);
    dijeda = y;
    if (!A.k) return;
    y ? A.k.suspend?.() : A.k.resume?.();
  };
  // HP bisa memutus suara sendiri (telepon masuk, pindah aplikasi, earphone dicabut).
  // Sentuhan atau tombol berikutnya menyalakannya lagi.
  const bangunkan = () => {
    if (A.k && !dijeda && A.k.state !== 'running') A.k.resume?.()?.catch?.(() => {});
  };
  for (const v of ['pointerup', 'touchend', 'click', 'keydown'])
    addEventListener(v, bangunkan, { capture: true, passive: true });

  let tNada = 0,
    tAlam = 6;
  A.modeJudul = false;
  // Dipanggil tiap frame: pindahkan telinga, sebar bunyi acak.
  A.perbarui = (dt, px, py, pz, yaw) => {
    if (!A.siap) return;
    const l = A.k.listener,
      fx = -Math.sin(yaw),
      fz = -Math.cos(yaw);
    if (l.positionX) {
      l.positionX.value = px;
      l.positionY.value = py;
      l.positionZ.value = pz;
      l.forwardX.value = fx;
      l.forwardY.value = 0;
      l.forwardZ.value = fz;
      l.upX.value = 0;
      l.upY.value = 1;
      l.upZ.value = 0;
    } else {
      l.setPosition(px, py, pz);
      l.setOrientation(fx, 0, fz, 0, 1, 0);
    }
    for (const j of A.jk)
      if (Math.hypot(j.x - px, j.z - pz) > 30) {
        const a = Math.random() * PI2,
          d = 9 + Math.random() * 13;
        j.x = px + Math.cos(a) * d;
        j.z = pz + Math.sin(a) * d;
        taruh(j.p, j.x, 0.3, j.z);
        j.g.gain.value = 0;
        j.g.gain.setTargetAtTime(KERAS[A.jk.indexOf(j)], A.k.currentTime, 1.5);
      }
    if (A.banyakSerangga > 0.5 && (tAlam -= dt) < 0) {
      tAlam = 5 + Math.random() * 9;
      const a = Math.random() * PI2,
        d = 16 + Math.random() * 22,
        di = { x: px + Math.cos(a) * d, y: 2, z: pz + Math.sin(a) * d },
        p = Math.random();
      if (p < 0.42) A.bunyi('kodok', { di, v: 0.5, gema: 0.12, laju: 0.9 + Math.random() * 0.25, jalur: A.serangga });
      else if (p < 0.58)
        A.bunyi('tokek', { di, v: 0.55, gema: 0.22, laju: 0.95 + Math.random() * 0.1, jalur: A.alam });
      else if (p < 0.74) A.bunyi('bambu', { di, v: 0.5, gema: 0.3, jalur: A.alam });
      else if (p < 0.86)
        A.bunyi('gonggong', {
          di: { x: di.x * 2 - px, y: 1, z: di.z * 2 - pz },
          dekat: 7,
          v: 0.5,
          gema: 0.4,
          laju: 0.85 + Math.random() * 0.3,
          jalur: A.alam
        });
      else A.bunyi('derit', { di, v: 0.35, gema: 0.25, laju: 0.7 + Math.random() * 0.4, jalur: A.alam });
    }
    if (A.modeJudul && (tNada -= dt) < 0) {
      tNada = 1.4 + Math.random() * 2.6;
      const i = [0, 1, 2, 3, 4, 5, 3, 1][(Math.random() * 8) | 0];
      A.bunyi('nada' + i, { v: 0.2, gema: 0.55, jalur: A.musik });
      if (Math.random() < 0.3)
        A.bunyi('nada' + Math.min(8, i + 3), { v: 0.11, gema: 0.6, tunda: 0.7, jalur: A.musik });
      if (Math.random() < 0.13) A.bunyi('gong', { v: 0.45, gema: 0.3, jalur: A.musik });
    }
  };

  // ---------- suara orang ----------
  // Semua kalimat seorang tokoh ada di satu file: suara/<tokoh>.mp3. Letaknya dicatat di letak-suara.js.
  // Kalimat yang direkam sendiri punya filenya sendiri: suara/<kode>.mp3.
  const file = {},
    pemutar = typeof Audio === 'function' ? new Audio() : null,
    lokal = location.protocol === 'file:'; // dibuka langsung dari folder: fetch tidak diizinkan browser
  let kini = null;
  A.pakaiUcapan = true;
  const JEDA = 0.22; // hening di ujung tiap kalimat
  const sendiri = n => S.SUARA_SENDIRI.includes(n) || !S.LETAK_SUARA[n],
    namaFile = n => (sendiri(n) ? n : S.NASKAH[n][0]);
  const unduh = f =>
    (file[f] ??= fetch('suara/' + f + '.mp3')
      .then(b => (b.ok ? b.arrayBuffer() : null))
      .catch(() => null)
      .then(isi => {
        if (!isi) delete file[f]; // gagal: boleh dicoba lagi nanti
        return isi;
      }));
  // Isi MP3 satu kalimat, atau null kalau tidak bisa diambil.
  const ambil = async n => {
    if (lokal) return null;
    const isi = await unduh(namaFile(n));
    if (!isi) return null;
    if (sendiri(n)) return isi.slice(0);
    const [awal, panjang] = S.LETAK_SUARA[n];
    return isi.slice(awal, awal + panjang);
  };
  // Ambil filenya lebih dulu supaya tidak telat saat dibutuhkan.
  A.siapkanKata = async daftar => {
    if (!lokal) for (const f of new Set(daftar.map(namaFile))) await unduh(f);
  };
  // iPhone hanya mengizinkan pemutar yang pernah dinyalakan lewat sentuhan.
  A.bukaPemutar = () => {
    if (!pemutar || pemutar.dataset.buka || !lokal) return;
    pemutar.dataset.buka = 1;
    pemutar.src = 'suara/wayan.mp3';
    pemutar.volume = 0;
    pemutar
      .play()
      ?.then(() => pemutar.pause())
      .catch(() => {});
  };
  // Mengucapkan satu kalimat. Hasilnya { lama } dalam detik, atau null bila suaranya tidak ada.
  A.kata = async (n, o = {}) => {
    A.diam();
    if (!A.pakaiUcapan) return null;
    const giliran = (kini = { tutup() {} });
    const isi = await ambil(n);
    if (kini !== giliran) return null;
    if (isi && A.siap) {
      let b;
      try {
        b = await A.k.decodeAudioData(isi);
      } catch {
        return null;
      }
      if (kini !== giliran) return null;
      const s = A.k.createBufferSource(),
        g = A.k.createGain();
      s.buffer = b;
      g.gain.value = o.v ?? 1;
      s.connect(g);
      let u = g;
      if (o.di) {
        const p = A.k.createPanner();
        p.panningModel = 'equalpower';
        p.distanceModel = 'inverse';
        p.refDistance = o.dekat || 5;
        taruh(p, o.di.x, o.di.y ?? 1.5, o.di.z);
        g.connect(p);
        u = p;
      }
      u.connect(A.jalurKata);
      const w = A.k.createGain();
      w.gain.value = o.gema ?? 0.05;
      u.connect(w);
      w.connect(A.gema);
      s.start();
      giliran.tutup = () => {
        g.gain.setTargetAtTime(0, A.k.currentTime, 0.04);
        s.stop(A.k.currentTime + 0.25);
      };
      return { lama: b.duration - (sendiri(n) ? 0 : JEDA) };
    }
    // dibuka langsung dari folder (file://): pakai pemutar biasa
    if (!isi && pemutar)
      return new Promise(jadi => {
        const [, , mulai, lama] = sendiri(n) ? [0, 0, 0, 0] : S.LETAK_SUARA[n];
        let tHenti;
        const beres = v => {
          pemutar.onplaying = pemutar.onerror = null;
          clearTimeout(tt);
          jadi(kini === giliran ? v : null);
        };
        const tt = setTimeout(() => beres(null), 1500);
        pemutar.onplaying = () => {
          const l = lama ? lama - JEDA : isFinite(pemutar.duration) ? pemutar.duration : 3;
          if (lama) tHenti = setTimeout(() => kini === giliran && pemutar.pause(), (l + 0.1) * 1000);
          beres({ lama: l });
        };
        pemutar.onerror = () => beres(null);
        // #t=awal,akhir: putar hanya bagian kalimat ini
        pemutar.src = `suara/${namaFile(n)}.mp3` + (lama ? `#t=${mulai},${(mulai + lama - 0.05).toFixed(3)}` : '');
        pemutar.volume = jepit(A.volume * (o.v ?? 1));
        pemutar.play()?.catch(() => beres(null));
        giliran.tutup = () => {
          clearTimeout(tHenti);
          pemutar.pause();
        };
        giliran.biasa = true;
      });
    return null;
  };
  // Saat dijeda, kalimat di pemutar biasa ikut berhenti lalu diteruskan.
  let kataTertahan = false;
  A.jedaKata = y => {
    if (!pemutar) return;
    if (y) {
      kataTertahan = !!kini?.biasa && !pemutar.paused;
      if (kataTertahan) pemutar.pause();
    } else if (kataTertahan) {
      kataTertahan = false;
      if (kini?.biasa) pemutar.play()?.catch(() => {});
    }
  };
  // Kerasnya suara saat ini (0..1), untuk menggerakkan mulut.
  const wadah = new Uint8Array(512);
  A.kerasKata = () => {
    if (kini?.biasa)
      return pemutar.paused ? 0 : 0.35 + 0.35 * Math.sin(performance.now() / 47) * Math.sin(performance.now() / 131);
    if (!A.siap || !kini) return 0;
    A.ukur.getByteTimeDomainData(wadah);
    let j = 0;
    for (let i = 0; i < 512; i += 2) j += (wadah[i] - 128) ** 2;
    return jepit(Math.sqrt(j / 256) / 26);
  };
  A.diam = () => {
    kini?.tutup();
    kini = null;
  };
})();
