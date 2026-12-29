# Skrip dan storyboard (diluluskan 29 Disember 2026)

**Tajuk:** MACAM MANA MERDEKA 118 DIBANGUN? *(kini Menara Merdeka Maybank)*
**Durasi:** 85 s, 2550 bingkai pada 30 fps. **Muzik:** 96 BPM, 1 bar = 2.5 s, jadi setiap potongan jatuh tepat pada bar.
**Palet:** tanah laterit emas-merah, teal gelap, cyan neon, oren senja.

| # | Masa | Visual | Kamera | Skrin (angka / ayat / sumber) | VO | SFX |
|---|---|---|---|---|---|---|
| 1 HOOK | 0-7.5 | Subuh berkabus di tapak kosong tanah merah, siluet Stadium Merdeka. Hologram cyan menara penuh menyala dari tanah ke langit, kemudian padam | Rendah di tanah, mendongak (crane up) | **678.9 m** / Lebih setengah kilometer ke langit / Wikipedia; ALCONPAT 2025 | Enam ratus tujuh puluh lapan meter ke langit. Tapi semuanya bermula di sebuah taman. | Angin, cengkerik, dengung hologram, impak ketika padam |
| 2 TAPAK ASAL | 7.5-20 | Taman Merdeka dengan pentas "cendawan" (rekaan semula), larut menjadi tempat letak kereta. Laser memetakan kontur tanah | Drone orbit perlahan mengelilingi stadium | **1958** / Taman Merdeka dibuka di tapak ini / The Vibes; Reclaim Merdeka Park | Di sebelahnya, Stadium Merdeka, tempat kemerdekaan diisytiharkan pada 1957. Taman ini kemudian menjadi tempat letak kereta. | Burung, imbasan laser |
| 3 ASAS | 20-35 | Kamera menembusi tanah. Cerucuk dilihat secara X-ray, sangkar tetulang, jentera korek, barisan lori konkrit, rakit dituang | Crane shot turun, kemudian macro pada tetulang | **4 m** / Tebal rakit konkrit di bawah menara / ALCONPAT 2025; The Edge | Sebelum naik ke langit, ia turun ke dalam bumi. Lebih seratus tiga puluh cerucuk ditanam. Di atasnya, rakit konkrit setebal empat meter. | Gerudi, enjin, konkrit |
| 4 MENARA NAIK | 35-55 | Timelapse siang-malam. Teras mendahului, 8 tiang mega, outrigger, kren, paip pam bercahaya, dron. Hologram bertukar jadi konkrit dan keluli | Orbit berpilin naik mengikut puncak teras | **500 m** / Konkrit dipam terus dari bumi / ALCONPAT 2025; The Edge | Satu teras konkrit. Lapan tiang mega. Rangka keluli mengikat semuanya. Konkrit dipam terus ke ketinggian kira-kira lima ratus meter. Siang dan malam, hingga seratus lapan belas tingkat. | Kren, pam berdenyut, siren jauh |
| 5 KACA & SPIRE | 55-67.5 | Panel kaca segi tiga terpasang secara gelombang, pantulan corak songket. Spire menjulur keluar. Reveal penuh waktu senja | Macro pada kaca, tarik keluar ke wide | **18,144** / Panel kaca bersegi, diilhamkan songket / Wikipedia; The Builders Report | Kemudian, kulitnya. Lapan belas ribu panel kaca, berkilau seperti songket. Dan puncaknya: seratus enam puluh meter keluli, ditolak naik dengan jek hidraulik. | Denting kaca, jek, **bass drop** pada reveal (62.5 s) |
| 6 KL 2057 | 67.5-85 | Kenderaan terbang, taman menegak, bandar bercahaya, menara kekal fokus. Tajuk akhir. Label **"Visualisasi masa depan"** sepanjang babak | Fly-through, berakhir dengan wide statik | **2057** / 100 tahun Merdeka / kiraan dari 1957 | Kini, ia Menara Merdeka Maybank. Kedua tertinggi di dunia. Dan pada 2057, apabila Merdeka genap seratus tahun, bagaimana rupa kota ini? Masa depan itu, kita yang bina. | Desir kenderaan, pad koir, gema akhir |

## Audio
- **Suara:** ElevenLabs "Shahrul - Resonant Documentary Narrator" (dalam, tenang, BM). Alternatif: "Daud M" (lebih berwibawa).
- **Muzik:** cadangan utama Eleven Music. Terma pelan perlu disahkan, terutama untuk TV/filem. Alternatif: disintesis dengan kod, tiada isu lesen.
- **SFX:** disintesis dengan kod atau ElevenLabs. Muzik diturunkan apabila VO bercakap.

## Teknik
- Three.js + GLSL, Chromium tanpa GPU (SwiftShader, 4 teras CPU). Setiap bingkai ditentukan oleh nombor bingkai sahaja.
- Bingkai disimpan dalam folder berasingan mengikut babak; bingkai yang sudah ada dilangkau apabila disambung.
- Teks dan sari kata ditindih selepas post-processing.
- Tiada GPU: volumetrik, DOF dan motion blur mesti dioptimumkan. Masa render akan diukur pada peringkat still.

## Perubahan selepas kelulusan (peringkat still)
- Babak 2: Stadium Negara (1962) tidak ditunjukkan pada 1958; muncul selepas imbasan laser. Kad "1958" tamat sebelum tapak bertukar menjadi tempat letak kereta.
- Susunan bangunan bandar, pentas cendawan dan reka bentuk 2057 ialah tafsiran, bukan peta atau pelan tepat.
- Prestasi: kira-kira 2-4 s sebingkai pada 1080p, jadi 2550 bingkai dianggar 1.5-2.5 jam.

## Format akhir: 9:16 (1080x1920)
Atas permintaan, versi akhir menegak. Kamera disusun semula bagi setiap babak (bukan potongan daripada 16:9); teks berada dalam zon selamat TikTok/Reels/Shorts. Versi 16:9 masih boleh dirender: `node render.js --w 1920 --h 1080 --frames 0 2550`.
