# Hidup di Kuala Lumpur — animasi (HyperFrames)

1080x1920 menegak, 39s, ilustrasi flat SVG + GSAP. Output: `final/KL_FINAL_1080p.mp4`.

| Masa | Babak |
|---|---|
| 0–4 | Intro: matahari naik di belakang skyline KL — "Sehari di Kuala Lumpur" |
| 4–9 | 06:30 Jam Pagi — LRT lalu, kereta sangkut, "PON! PON!" |
| 9–14 | 07:45 Lepak Mamak — teh tarik ditarik, roti canai, nasi lemak |
| 14–19 | 09:00 Kejar Deadline — notifikasi, jam berpusing, kopi x3 |
| 19–24 | 17:00 Hujan Pukul 5 — hujan, kilat + guruh, payung |
| 24–29 | 20:00 Pasar Malam — tanglung, satay berasap, cendol, apam balik |
| 29–34 | Satu Kota, Ramai Budaya — masjid, tokong, kuil; "Dah makan?" |
| 34–39 | Penutup: "Sesak. Panas. Mahal. Tapi inilah rumah kita." + bunga api |

SFX: whoosh/pop/click/ding/boom + hujan & hon (disintesis dengan ffmpeg). Muzik: sama seperti projek SNOVAX.

Render semula:
```
cd kl && npx --yes hyperframes@0.10.46 render -q delivery -o ../final/KL_FINAL_1080p.mp4
```

## Voiceover (BM)
Dijana dengan Meta MMS-TTS Bahasa Melayu (`facebook/mms-tts-zlm`, lesen **CC-BY-NC 4.0 — bukan komersial**),
4 seed per baris, dipilih automatik ikut ketepatan transkripsi Whisper. Fail: `kl/assets/vo/vo0–7.wav`.

| Masa | Ayat |
|---|---|
| 0.70 | Selamat datang ke Kuala Lumpur. |
| 4.35 | Enam setengah pagi. Keluar awal pun, tetap sangkut jam. |
| 9.35 | Singgah mamak dulu. Roti canai, nasi lemak, teh tarik satu! |
| 14.35 | Sembilan pagi. Emel, mesyuarat, kopi cawan ketiga. |
| 19.30 | Pukul lima petang, hujan, tepat masa setiap hari. (kilat + guruh pada "hujan", 20.68s) |
| 24.40 | Malam di Kuala Lumpur baru bermula. |
| 29.40 | Melayu, Cina, India. Satu kota, ramai budaya. |
| 34.40 | Sesak, panas, mahal, tapi inilah rumah kita. |

Muzik diturunkan 0.5 → 0.28 supaya suara jelas.
