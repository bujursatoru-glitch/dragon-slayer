/* =====================================================================
   DRAGON-SLAYER · BABAK KETIGA: "Janji di Gerbang Hitam"
   Menyatukan kisah SAM (The Last Tear, Babak Kedua) dengan kisah
   Lux & Lyra (12 BAB) dan Veyra, Raja Naga.
   - SAM tetap tokoh utama; Lux & Lyra hadir lewat 12 kenangan (kilas balik sepia).
   - 6 bab masa kini, tiap bab punya tujuan gameplay (peta cerita + pasukan bayangan
     + pemimpin), bab VI ditutup duel melawan Veyra (mesin PVP VS AI).
   - Relik (koleksi tanpa statistik: tidak memengaruhi PvP/Boss Raid), misi sampingan,
     misteri bertahap, notifikasi bab.
   - Simpanan baru hanya di SAVE.u3 (tidak menyentuh akun, mata uang, inventaris).
   - Dimainkan solo (offline atau online tanpa room); tidak menyentuh multiplayer.
   ===================================================================== */
(function () { 'use strict';
const W = window, DOC = document;
if (!W.STORYX || !STORYX.D || !STORYX.VN || typeof G === 'undefined' || typeof UI === 'undefined' || typeof SAVE === 'undefined') { console.warn('[U3] story engine not found, Babak Ketiga disabled'); return; }
const X = STORYX, D = X.D, VN = X.VN, EXS = X.EXSHEET;
const SS = () => X.S();
const T2 = (en, id) => { try { return TR(en, id); } catch (e) { return id; } };
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const RN = ['', 'I', 'II', 'III', 'IV', 'V', 'VI'];
const U3 = W.U3 = { v: 1, run: null, duel: null, busy: 0 };

const U3_VEYRA_VN = "assets/veyra-vn.webp?v=e3c71073";
const U3_LUX_VN = "assets/lux-vn.webp?v=947ced6b"; const U3_LYRA_VN = "assets/lyra-vn.webp?v=0ee5b387";
/* ---------- Babak Ketiga: scenes (Indonesian, like the rest of the story) ---------- */
const MEM_IN = (n, t) => ['@fade out 500', '@hide all', '@bg black', '@tint sepia', '@music memory', '@fx light', '@fade in 800', '@title Kenangan ' + n + '|' + t];
const MEM_OUT = ['@fade out 700', '@hide all', '@tint none', '@fx none', '@fade in 400'];
const SC = {
/* ===================== KENANGAN LUX & LYRA (dua ratus tahun lalu) ===================== */
u3_m1: [...MEM_IN('I', 'Jangan Pergi'),
  ': Dua ratus tahun lalu. Istana Azure.',
  ': Langit di luar gerbang utama berwarna merah gelap. Desa di utara sudah dihancurkan semalam oleh pasukan Veyra, Raja Naga yang ingin menguasai dunia.',
  '@show lyra.sad L', '@show lux.normal R',
  'lyra.sad: Kamu minggir, Lux.',
  'lux.serious: Tidak. Lyra, tolong. Malam ini saja, dengarkan aku. Jangan pergi.',
  'lux.sad: Kamu tahu apa yang paling aku takuti? Bukan Veyra. Bukan mati. Pulang ke istana ini, membuka pintu kamar, dan kamu tidak ada di sana.',
  'lyra.cry: Kamu pikir aku tidak takut? Aku tidak bisa tidur kalau kamu tidak ada di sampingku. Setiap malam aku selalu memegang tanganmu dulu baru bisa tidur.',
  'lyra.serious: Aku tidak pergi karena ingin jadi pahlawan. Aku pergi karena aku tidak mau kehilangan kamu.',
  ': Dari telapak tangan Lyra yang kosong keluar cahaya biru-putih yang lembut.',
  'lyra.calm: Tanganku ini cuma bisa menyembuhkan. Cahaya ini cuma bisa menutup gerbang Veyra. Tapi cahaya ini tidak bisa melindungiku. Makanya aku butuh kamu.',
  'lyra.smile: Kamu adalah tamengku, aku adalah cahayamu. Kalau kita bersama, kita tidak bisa dikalahkan.',
  'lux.closed: ...Ya sudah. Kamu pergi. Tapi aku ikut.',
  'lux.serious: Aku ada tepat di belakangmu. Kalau kamu terluka, aku akan membawamu pulang paksa. Itu perjanjiannya. Tidak bisa ditawar.',
  'lyra.laugh: Deal.',
  'lux.smile: Bukan ujung jubahku yang kamu pegang, Lyra. Pegang tanganku.',
  'lyra.serious: Aku janji tidak akan hilang. Dan kamu juga janji, jangan mati duluan. Kita pulang bersama. Janji?',
  'lux.smile: Janji. Kita pergi bersama, kita pulang bersama.',
  '@lore u3_promise', ...MEM_OUT],
u3_m2: [...MEM_IN('II', 'Satu Langkah di Belakangmu'),
  ': Hari pertama perjalanan. Lux sengaja berjalan cepat, berharap Lyra kelelahan dan minta pulang.',
  '@show lyra.angry L', '@show lux.normal R',
  'lyra.angry: Lux! Kamu pikir aku bakal menyerah cuma karena kakiku pegal?',
  ': Lyra tersandung. Dalam sekejap perisai cahaya biru mengurungnya dari segala arah.',
  'lyra.surprised: ...Lux. Aku cuma tersandung batu.',
  'lux.shy: Batunya bisa saja berbahaya.',
  'lyra.laugh: Pangeran Naga Biru memasang perisai untuk melawan batu!',
  ': Malamnya mereka beristirahat di hutan. Lyra tidak bisa tidur sebelum menggenggam tangan Lux.',
  'lyra.sleepy: Jangan dilepas, ya.',
  'lux.calm: Tidak akan.',
  ': Pagi harinya tangan Lux kesemutan sampai ke siku. Semalaman ia tidak melepasnya.', ...MEM_OUT],
u3_m3: [...MEM_IN('III', 'Desa yang Hancur'),
  '@fx embers', ': Desa Utara, di lembah kaki gunung. Tidak ada satu rumah pun yang masih berdiri.',
  '@show lyra.cry L',
  'lyra.cry: Tidak ada... tidak ada siapa pun...',
  ': Dari balik tungku yang runtuh, seorang anak kecil mengintip. Satu-satunya yang selamat.',
  '@show anak.fear R',
  'anak.fear: Jangan... jangan bakar aku...',
  'lyra.sad: Tidak apa-apa. Lihat, tanganku kosong.',
  ': Lyra memeluk anak itu dan menyalakan cahayanya. Luka bakar di lengan kecil itu menutup perlahan. Lyra menangis sepanjang waktu.',
  'anak.surprised: Kakak... bercahaya. Seperti bintang.',
  'lyra.smile: Kalau begitu, ingat bintang ini. Selama kamu ingat, kamu tidak sendirian.',
  ': Lux berdiri di belakang mereka berdua, menghadap ke luar, dan tidak membiarkan apa pun mendekat.',
  ': Malam itu Lyra bermimpi buruk tentang desa itu. Ia terbangun sambil menangis dan langsung memeluk Lux. Lux memeluknya balik sampai Lyra tertidur lagi.',
  '@lore u3_north', ...MEM_OUT],
u3_m4: [...MEM_IN('IV', 'Kamu Tidak Harus Melindungiku'),
  ': Monster bayangan kecil milik Veyra menyerang. Lux maju sendirian dan tidak membiarkan Lyra ikut bertarung.',
  '@show lyra.angry L', '@show lux.hurt R',
  'lyra.angry: Kenapa kamu selalu begitu?! Aku bukan bebanmu, Lux!',
  'lux.serious: Aku tidak pernah bilang kamu beban.',
  'lyra.cry: Tapi kamu bertarung seolah-olah aku tidak ada! Kamu tidak percaya padaku!',
  'lux.sad: ...Aku tahu kamu kuat. Tapi kalau kamu terluka, hatiku yang hancur.',
  ': Itu pertengkaran hebat pertama mereka. Akhirnya Lux membiarkan Lyra menyembuhkan lukanya.',
  'lyra.sad: Diam. Jangan bergerak.',
  ': Tangan Lyra menempel di luka Lux lama sekali, jauh lebih lama daripada yang diperlukan.', ...MEM_OUT],
u3_m5: [...MEM_IN('V', 'Pengalaman yang Tak Ingin Diulang'),
  '@fx rain', ': Hujan deras di tengah hutan. Mereka berteduh di gua kecil. Hanya ada satu tempat yang kering.',
  '@show lyra.sad L', '@show lux.normal R',
  ': Lyra menggigil. Lux membuka jubahnya, menutupi Lyra, lalu memeluknya dari belakang supaya hangat.',
  ': Sepanjang malam Lyra mendengar detak jantung Lux.',
  'lyra.shy: Kalau gini terus... aku betah.',
  'lux.shy: Kalau kamu betah, aku tidak mau pulang.',
  ': Mereka ketiduran sambil berpelukan. Jubah biru itu ditinggalkan di gua keesokan harinya, karena Lyra bilang gua itu sekarang milik mereka.', ...MEM_OUT],
u3_m6: [...MEM_IN('VI', 'Surat dari Istana'),
  '@show lux.normal L', '@show utusan.serious R',
  'utusan.serious: Surat dari Istana Azure, Pangeran. Klan memerintahkan Pangeran pulang. Putri Lyra ditinggalkan. Klan menganggapnya terlalu lemah karena tidak membawa senjata.',
  ': Lux membaca surat itu sekali. Lalu merobeknya di depan utusan.',
  'lux.angry: Kalau kalian mau aku pulang, bawa juga Lyra. Kalau Lyra tidak pulang, aku juga tidak pulang.',
  '@hide utusan', '@show lyra.cry R',
  ': Malamnya Lyra menangis. Ia merasa menjadi beban.',
  'lyra.cry: Mereka benar. Aku tidak bisa bertarung. Aku cuma bisa...',
  'lux.serious: Lihat aku.',
  ': Lux memegang wajah Lyra dengan kedua tangannya.',
  'lux.smile: Kamu bukan beban. Kamu alasanku pulang.', ...MEM_OUT],
u3_m7: [...MEM_IN('VII', 'Pasar Kota Perbatasan'),
  '@music village', ': Kota terakhir sebelum wilayah Veyra. Untuk pertama kalinya mereka bisa menjadi sepasang kekasih biasa, bukan Pangeran dan Putri.',
  '@show lyra.happy L', '@show pedagang.normal R',
  'lyra.happy: Lux, lihat! Pita biru! Belikan, ya?',
  'pedagang.smile: Pilihan bagus, Nona. Pita ini tidak pernah lepas dari pemiliknya.',
  ': Lux pura-pura tidak peduli, lalu tetap membayarnya. Dua kali lipat. Ia berbisik supaya pedagang bertudung itu tidak bercerita apa-apa.',
  '@hide pedagang', '@show lux.shy R',
  ': Mereka makan di warung kecil dan saling menyuapi. Lyra tertawa lepas.',
  'lux.smile: Aku ingin hari seperti ini setiap hari, kalau perang sudah selesai.',
  'lyra.happy: Janji ya?',
  ': Tiba-tiba terdengar teriakan. Seekor goblin merampok toko di ujung pasar.',
  'lyra.serious: Biar aku yang melawannya!',
  'lux.serious: Jangan sekarang, Lyra. Biar aku saja.',
  'lyra.angry: Tunggu, Lux! Aku tidak mau merepotkanmu terus. Aku saja yang melawan!',
  ': Lux mengangkat tongkatnya. "Rantai Cahaya." Rantai bercahaya melilit Lyra dengan lembut dan menahannya di tempat.',
  'lux.calm: Kau tunggu di situ saja. Biar aku yang melawan goblin itu.',
  ': Goblin itu lari terbirit-birit. Ibu penjaga toko berterima kasih dan memberi Lux sebutir batu safir sakti.',
  '@hide lux', '@show ibutoko.smile R',
  'ibutoko.smile: Simpan ini, Nak. Batu ini menyimpan cahaya. Suatu hari kalian akan membutuhkannya.',
  '@hide ibutoko', '@show lux.normal R',
  'lyra.angry: Kenapa kau merantaiku? Aku sudah bilang aku ingin melawan goblin itu!',
  'lux.serious: Jangan!! Lebih baik kau simpan kekuatanmu untuk melawan Veyra.',
  ': Rantai itu ia lepaskan. Tapi malam itu, di penginapan, Lyra memperhatikan tangan Lux yang lama sekali menatap tongkatnya.',
  '@lore u3_chain', ...MEM_OUT],
u3_m8: [...MEM_IN('VIII', 'Mimpi Buruk Lyra'),
  '@bg stars', ': Lyra bermimpi. Di mimpi itu seseorang berdiri di antara rantai yang terbakar.',
  '@show lyra.fear L', '@show veyra.smile R',
  'veyra.smile: Putri Naga Cahaya. Kau datang jauh-jauh hanya dengan tangan kosong.',
  'veyra.calm: Tinggalkan Lux, maka aku akan mengampuni klanmu.',
  'lyra.fear: Apa yang kau inginkan dariku?',
  'veyra.serious: Cahayamu. Hanya itu. Cahaya yang menutup gerbang juga bisa membukanya.',
  '@hide veyra', '@bg black',
  ': Lyra terbangun dengan keringat dingin dan langsung mencari Lux. Lux yang sedang berjaga malam memeluknya.',
  '@show lux.serious R',
  'lux.serious: Jangan dengarkan dia. Kalau dia berani menyentuhmu lewat mimpi, aku akan masuk ke mimpimu dan melindungimu di sana juga.',
  ': Sejak malam itu Lux tidak pernah tidur nyenyak. Ia selalu memastikan Lyra tidur lebih dulu.',
  '@lore u3_light', ...MEM_OUT],
u3_m9: [...MEM_IN('IX', 'Luka Lyra yang Cukup Parah'),
  ': Hutan mulai sepi. Jalanan menyempit. Tangan mereka sempat terlepas.',
  ': Dari semak-semak seekor serigala bayangan melompat. Matanya merah, tubuhnya berasap hitam. Targetnya bukan Lux. Targetnya Lyra.',
  '@show lux.surprised R', 'lux.surprised: LYRA!', '@shake 8',
  ': Taringnya menancap di bahu Lyra. Tongkat Lux menghantam serigala itu, tetapi tongkatnya hanya menembus asap.',
  ': Lyra mengulurkan tangannya yang berdarah. Cahayanya redup, tapi begitu menyentuh serigala itu, bayangan itu hancur seperti abu.',
  '@show lyra.hurt L',
  'lux.cry: Lyra! Lihat aku! Jangan tutup mata!',
  'lyra.hurt: Lux, aku gak apa-apa... cuma digigit dikit...',
  'lux.angry: Dikit apanya?! Kamu berdarah karena aku! Karena aku melepaskan tanganmu!',
  'lyra.sad: Lux... lihat aku. Aku masih di sini. Jangan salahkan dirimu.',
  'lux.cry: Aku janji satu goresan saja, aku akan membawamu pulang. Tapi aku tidak bisa pulang tanpa kamu.',
  'lyra.smile: Makanya jangan bawa aku pulang. Gendong aku aja.',
  ': Lux menggendongnya sepanjang jalan ke kota. Malamnya ia tidak tidur, sampai Lyra menariknya ke samping tempat tidur.',
  'lux.sad: Aku tidak akan melepaskan tanganmu lagi, Lyra. Tidak akan pernah lagi.',
  'lyra.calm: Aku percaya.', ...MEM_OUT],
u3_m10: [...MEM_IN('X', 'Pertarungan yang Tertunda'),
  '@bg temple', '@show lyra.surprised L', '@show pendeta.calm R',
  'pendeta.calm: Kalian berdua sudah ditakdirkan. Kalau mau, aku bisa menikahkan kalian malam ini juga, sebelum perang.',
  'lyra.happy: Lux...!',
  '@hide pendeta', '@show lux.sad R',
  'lux.sad: Aku tidak mau menikahimu dalam keadaan takut. Aku mau menikahimu saat dunia sudah aman, saat kamu bisa tertawa tanpa takut.',
  'lyra.cry: ...Aku mengerti.',
  ': Mereka bertukar janji, bukan dengan cincin, tapi dengan genggaman tangan.',
  'lux.smile: Setelah ini selesai, kita menikah.',
  '@hide lyra', ': Ketika Lyra keluar menghirup udara malam, Lux tetap tinggal di kuil.',
  '@show pendeta.serious L',
  'pendeta.serious: Kau bertanya soal Gerbang Hitam, Pangeran. Jawabannya tidak akan kau sukai. Gerbang itu hanya bisa ditutup dari dalam.',
  'lux.closed: ...Jangan beri tahu dia.',
  '@lore u3_gate', ...MEM_OUT],
u3_m11: [...MEM_IN('XI', 'Satu Langkah Lebih Depan'),
  '@bg stars', ': Gerbang Hitam terlihat dari kejauhan. Tangan Lyra dingin. Lux menggenggamnya lebih erat.',
  '@show lyra.sad L', '@show lux.calm R',
  ': Malam terakhir sebelum wilayah Veyra. Tidak ada perang, tidak ada monster. Hanya mereka berdua di bawah bintang.',
  'lyra.calm: Bintangnya banyak sekali.',
  ': Lyra bersandar di bahu Lux. Lux mencium keningnya pelan.',
  'lux.smile: Besok apa pun yang terjadi, ingat janji kita. Kita pergi bersama, kita pulang bersama.',
  ': Lyra memejamkan mata. Ia tidak melihat bahwa Lux menatap Gerbang Hitam jauh lebih lama daripada menatap bintang.', ...MEM_OUT],
u3_m12: [...MEM_IN('XII', 'Saat yang Ditunggu-tunggu'),
  ': Pagi hari, di depan Gerbang Hitam. Pasukan bayangan Veyra sudah menunggu.',
  '@show lyra.serious L', '@show lux.serious R',
  'lux.serious: Lyra, tetap di belakangku.',
  'lyra.smile: Iya, aku di belakangmu. Aku selalu di belakangmu.',
  ': Mereka melangkah maju bersama, bergandengan tangan, menuju Gerbang Hitam.',
  '@fade out 600', '@hide all', '@bg black', '@fade in 600',
  ': Yang terjadi di dalam tidak pernah ditulis siapa pun. Mata rantai di tangan SAM mengingatnya.',
  '@show veyra.laugh R', 'veyra.laugh: Akhirnya. Putri Naga Cahaya, datang sendiri ke pintuku.',
  '@show lux.angry L', ': Lux mengangkat tongkatnya. Rantai Cahaya melesat dan melilit tubuh Raja Naga berlapis-lapis.',
  'veyra.angry: Rantai? Kau pikir rantai bisa menahanku selamanya?!',
  'lux.serious: Tidak selamanya. Cukup sampai dia keluar.',
  '@hide veyra', '@show lyra.surprised R',
  ': Cahaya Lyra mulai menutup gerbang. Lalu Lyra mengerti apa yang tidak pernah Lux katakan: gerbang itu menutup dari dalam.',
  'lyra.fear: Lux... jangan.',
  ': Untuk pertama kalinya sejak malam serigala, Lux melepaskan tangannya. Ia melangkah satu langkah lebih depan, dan mendorong Lyra keluar menembus cahaya yang menyempit.',
  'lux.smile: Maaf. Kali ini aku yang jalan duluan.',
  'lux.calm: Kita tetap pulang bersama. Aku cuma pulang sedikit terlambat.',
  'lyra.cry: LUX!!',
  '@flash', '@shake 10', '@fade out 900', '@hide all',
  ': Dunia menulis bahwa sepuluh naga menyegel Raja Naga. Dunia tidak pernah menulis nama mereka berdua.',
  '@lore u3_history', ...MEM_OUT],

/* ===================== BAB-BAB MASA KINI ===================== */
u3_c1_in: ['@bg stars', '@music mystery', '@fx light', '@title Babak Ketiga · Bab I|Pita yang Tidak Pernah Lepas',
  '@show sam.serious L', '@show raven.normal R',
  'raven.normal: Ada laporan dari Whispering Glade. Makhluk bayangan. Tidak berdarah, tidak punya bayangan sendiri.',
  'sam.serious: Ordo lagi?',
  'raven.serious: Bukan. Ordo tidak bisa membuat yang seperti ini. Yang seperti ini terakhir dicatat dua ratus tahun lalu.',
  '@hide raven', '@show lyra.normal R',
  'sam.confused: Lyra? Kau diam sejak tadi.',
  'lyra.surprised: Eh? Aku? Aku cuma... mikirin makan siang!',
  'lyra.serious: ...Ayo. Aku temani. Tapi kalau kau melihat sesuatu yang aneh, jangan disentuh sebelum aku lihat dulu.',
  ': Tujuan: kalahkan bayangan Veyra di Whispering Glade.'],
u3_c1_out: ['@bg stars', '@music sorrow', '@show sam.confused L', '@show lyra.normal R',
  ': Di tempat bayangan terakhir hancur, tertinggal sebuah lencana perak berukir gerbang, dan sekeping perisai biru yang retak.',
  'sam.confused: Waktu kusentuh, aku melihat sesuatu. Seorang perempuan di depan gerbang istana. Ia memohon pada seseorang... Wajahnya mirip sekali denganmu, Lyra.',
  'lyra.laugh: Hahaha! Banyak yang bilang wajahku pasaran!',
  '@show sya.serious L', 'sya.serious: Tanganmu gemetar.',
  'lyra.sad: ...Udaranya dingin, Sya.',
  ': SYA tidak bertanya lagi. Tapi matanya tidak pernah lepas dari pita biru di kepala Lyra.',
  '@lore u3_shadow'],
u3_c2_in: ['@bg black', '@music mystery', '@fx snow', '@title Babak Ketiga · Bab II|Desa di Bawah Desa',
  '@show sam.serious L', '@show raven.serious R',
  'raven.serious: Arsip yang lolos dari api Ordo menyebut sesuatu yang tidak pernah kau dengar, Nak. Sebelum ada Lereng Hening, di lembah itu ada desa lain.',
  'raven.sad: Desa Utara. Dihancurkan dalam satu malam oleh raja naga yang namanya tidak boleh ditulis.',
  'sam.surprised: Desaku dibangun di atas kuburan desa lain?',
  'raven.normal: Bayangan berkumpul di reruntuhannya, di Snowdrift Pass. Seolah mereka mencari sesuatu yang tertinggal.',
  ': Tujuan: bersihkan reruntuhan Desa Utara di Snowdrift Pass.'],
u3_c2_out: ['@bg stars', '@music sorrow', '@fx snow', '@show sam.sad L', '@show lyra.sad R',
  ': Di bawah salju, SAM menemukan seekor burung kayu kecil. Di sayapnya terukir bintang dengan sudut yang tidak rata.',
  'sam.sad: Ibu punya ukiran seperti ini di jendela rumah kami. Bintang kecil, sudutnya miring. Katanya dari kakek buyutnya.',
  'lyra.cry: ...',
  'sam.confused: Lyra?',
  'lyra.sad: Bintangnya... digambar oleh tangan anak kecil. Makanya sudutnya miring.',
  '@show raven.calm L', 'raven.calm: Arsip juga mencatat satu hal lagi. Ada satu anak yang selamat malam itu. Dialah yang membangun Lereng Hening.',
  '@hide raven', '@show sam.surprised L',
  'lyra.smile: (berbisik) Kamu punya matanya.',
  '@lore u3_blood'],
u3_c3_in: ['@bg black', '@music castle', '@fx rain', '@title Babak Ketiga · Bab III|Surat yang Dirobek',
  '@show sya.serious L', '@show lyra.normal R',
  'sya.serious: Lyra. Pitamu itu umurnya lebih tua dari kota mana pun yang pernah kulihat.',
  'lyra.laugh: Pita ini? Aku beli di pasar kok! Diskon!',
  'sya.serious: Di pasar mana?',
  'lyra.sad: ...',
  '@show sam.serious L', 'sam.serious: Ada bayangan yang membawa segel kerajaan di Mossy Hollow. Seorang utusan. Ayo.',
  ': Tujuan: kalahkan Utusan Bayangan di Mossy Hollow.'],
u3_c3_out: ['@bg black', '@music sorrow', '@show sam.confused L', '@show lyra.fear R',
  ': Dari jubah Utusan Bayangan jatuh selembar surat yang dirobek, dan sepotong jubah biru yang lapuk.',
  'sam.confused: "Kepada Pangeran Lux, dari Istana Azure..." Siapa Lux?',
  'lyra.cry: Jangan dibaca... tolong.',
  ': Lyra mengambil surat itu dengan kedua tangan, lalu memeluknya.',
  '@show sya.calm L',
  'sya.calm: Kau tidak harus cerita sekarang. Tapi jangan bilang kau tidak apa-apa.',
  'lyra.sad: ...Setelah pasar. Aku cerita setelah kita sampai di pasar perbatasan.'],
u3_c4_in: ['@bg black', '@music village', '@title Babak Ketiga · Bab IV|Pasar Kota Perbatasan',
  '@show sam.serious L', '@show lyra.serious R',
  'lyra.serious: Jalan ini dulu menuju Pasar Kota Perbatasan. Kota terakhir sebelum wilayahnya.',
  'sam.serious: Wilayah siapa?',
  'lyra.sad: Nanti, Sam. Sekarang ada goblin yang merampok kereta pedagang di Goblin Trail. Lagi.',
  'lyra.smile: Kali ini... aku tidak mau dirantai di pinggir jalan. Aku ikut bertarung, ya?',
  ': Tujuan: usir perampok goblin di Goblin Trail.'],
u3_c4_out: ['@bg stars', '@music camp', '@show bian.normal R', '@show lyra.surprised L',
  ': Kereta yang diselamatkan ternyata milik seorang pedagang bertudung. Ia menatap pita di kepala Lyra lama sekali.',
  'bian.smile: Pita biru itu. Aku ingat. Aku yang menjualnya.',
  'bian.normal: Dua ratus tahun lalu, di Pasar Kota Perbatasan, pada seorang pangeran yang pura-pura tidak peduli. Ia membayar dua kali lipat supaya aku tidak bercerita apa-apa pada kekasihnya.',
  'lyra.cry: ...Dasar Lux. Dia bilang harganya murah.',
  '@hide bian', '@show sam.serious R',
  'lyra.sad: Namaku Lyra. Putri Naga Cahaya dari Istana Azure. Cahaya yang kau lihat sekarang... cuma sisa yang tertinggal setelah aku menutup Gerbang Hitam.',
  'lyra.serious: Dunia bilang sepuluh naga menyegel Raja Naga. Itu tidak benar. Ada dua yang masuk lebih dulu.',
  'sam.surprised: Kau... dan Lux.',
  'lyra.calm: Pangeran Naga Biru. Tamengku. Dan aku cahayanya.',
  'sam.serious: Di mana dia sekarang?',
  'lyra.smile: Dia belum pulang.',
  ': Lyra tertawa kecil, seperti biasa. Kali ini SAM tahu kenapa ia selalu tertawa.',
  '@lore u3_veyra'],
u3_c5_in: ['@bg black', '@music boss_malgrim', '@title Babak Ketiga · Bab V|Gema Raja Naga',
  '@show sam.serious L', '@show lyra.fear R',
  'lyra.fear: Hall of Whispers. Bayangan di sana bisa bicara. Mereka meniru suara yang mengirim mereka.',
  'lyra.serious: Dulu mereka datang sebagai serigala dan mengincarku. Sekarang mereka datang sebagai pemburu. Dan yang mereka cari kamu, Sam.',
  ': Tujuan: hadapi Gema Veyra di Hall of Whispers.'],
u3_c5_out: ['@bg black', '@music reddragon', '@show sam.angry L', '@show veyra.smile R', '@dim R .75',
  ': Gema itu hancur. Tapi suaranya tetap tinggal, suara seorang raja yang terlalu lama dirantai.',
  'veyra.smile: Anak dari Desa Utara. Akhirnya. Kau membawa sesuatu milikku.',
  'sam.angry: Aku tidak membawa apa pun milikmu.',
  'veyra.laugh: Cahaya, anak bintang. Sisa cahaya yang dulu menyembuhkan lengan kakek buyutmu. Ia mengalir di darahmu.',
  'veyra.calm: Inkuisitormu mendengar tiga suara di kepalanya. Tidak satu pun milikku. Aku tidak perlu berbisik pada siapa pun.',
  'veyra.smile: Sepuluh naga menancapkan pasak di atas segelku. Setiap naga yang kalian bunuh, satu rantai mengendur. Terima kasih, pemburu naga.',
  'sam.surprised: ...Aurelia.',
  '@hide veyra', '@show lyra.serious R',
  'lyra.serious: Itu sebabnya dia mengincarku dua ratus tahun lalu, dan mengincarmu sekarang. Cahaya yang menutup Gerbang Hitam juga bisa membukanya dari luar.',
  'sam.sad: Jadi setiap naga yang kubunuh...',
  '@show sya.serious L', 'sya.serious: Bukan salahmu, Sam. Tapi sekarang jadi urusanmu.',
  '@lore u3_stakes'],
u3_c6_in: ['@bg black', '@music abyss', '@title Babak Ketiga · Bab VI|Satu Langkah Lebih Depan',
  '@show sam.serious L', '@show lyra.serious R',
  ': Gerbang Hitam bergetar untuk pertama kalinya dalam dua ratus tahun. Retakannya menyala merah.',
  'lyra.serious: Rantainya mulai putus. Kalau dia keluar sekarang, tidak ada yang bisa menutupnya lagi.',
  '@show sya.smile L', ': SYA menggenggam tangan SAM. Lyra melihat itu, dan tersenyum seperti orang yang mengingat sesuatu.',
  'lyra.smile: Kalian mengingatkanku pada seseorang.',
  ': Tujuan: tembus pasukan bayangan di Gate of Screams, menuju Gerbang Hitam.'],
u3_c6_duel: ['@bg black', '@music reddragon', '@show veyra.smile R', '@show lyra.serious L',
  ': Di mulut Gerbang Hitam berdiri seorang lelaki berambut hitam panjang. Rantai yang dulu bercahaya melilit tubuhnya, menghitam, dan masih terhubung ke dalam gerbang.',
  'veyra.smile: Lyra. Cahayamu semakin redup.',
  'lyra.serious: Dan kau masih dirantai.',
  'veyra.laugh: Rantai milik kekasihmu. Ia memegangnya dua ratus tahun. Tangannya pasti sudah lelah.',
  '@hide lyra', '@show sam.angry L',
  'veyra.serious: Anak bintang. Berikan cahayamu, dan lembahmu tidak akan terbakar untuk ketiga kalinya.',
  'sam.angry: Lembahku tidak butuh ampunanmu.',
  'veyra.angry: Kalau begitu, ambil pedangmu.',
  ': Tujuan: kalahkan Veyra, Raja Naga.'],
u3_c6_out: ['@bg black', '@music lastdragon', '@show veyra.hurt R', '@show sam.serious L',
  ': Veyra jatuh berlutut. Lalu ia tertawa.',
  'veyra.laugh: Kau tidak mengalahkanku, anak bintang. Lihat.',
  ': Rantai di tubuhnya menegang. Sesuatu di dalam gerbang menariknya kembali, pelan, keras kepala, tanpa berhenti.',
  'veyra.angry: Dua ratus tahun... dan kau masih tidak mau melepaskannya!',
  '@hide veyra', '@shake 8', ': Raja Naga terseret kembali ke dalam gelap. Gerbang Hitam tidak tertutup sempurna. Retakannya tetap menyala.',
  '@show lyra.cry R',
  'lyra.cry: Lux... dia masih memegangnya. Dia masih di sana.',
  '@boss veyra'],
u3_epi: ['@fade out 500', '@hide all', '@bg stars', '@music lastdragon', '@fx light', '@fade in 700',
  '@show sam.serious L', '@show lyra.sad R',
  ': Pagi datang di depan Gerbang Hitam. Retakannya masih menyala merah, tapi tidak lagi bergetar.',
  'lyra.sad: Dua ratus tahun aku tertawa supaya tidak ada yang bertanya. Ternyata dia juga belum melepaskan tangannya.',
  'sam.serious: Kalau begitu kita jemput dia.',
  'lyra.surprised: Sam...',
  'sam.calm: Aku pemburu naga. Selama ini aku memburu yang salah. Kali ini aku mau menjemput seseorang pulang.',
  '@show sya.smile L', 'sya.smile: Kita pergi bersama...',
  'lyra.laugh: ...kita pulang bersama!',
  '@card BABAK KETIGA SELESAI · Rantai itu masih ditarik dari dalam. Kisah berlanjut.',
  '@lore u3_end'],
/* ===================== MISI SAMPINGAN ===================== */
u3_bian2: ['@bg temple', '@music mystery', '@show sam.normal L', '@show bian.normal R',
  'bian.normal: Kau kembali. Mau dengar sisa cerita pita itu?',
  'bian.smile: Pangeran itu kembali sendirian keesokan harinya. Ia membeli lagi satu pita, warna yang sama. Ia bilang, "Untuk cadangan. Dia suka menghilangkan barang."',
  'bian.sad: Pita kedua itu tidak pernah ia ambil. Aku menyimpannya dua ratus tahun. Bawalah. Pedagang tidak memihak, katanya. Aku sudah lama berhenti percaya itu.',
  '@rel bian 1'],
u3_grave: ['@bg stars', '@music sorrow', '@fx snow', '@show sam.sad L', '@show lyra.calm R',
  ': Di Snowdrift Pass, SAM menancapkan sebatang kayu dengan bintang bersudut miring di atas reruntuhan Desa Utara.',
  'sam.sad: Untuk yang tidak sempat dikubur.',
  'lyra.smile: Dia pasti senang. Anak itu dulu takut sekali sendirian.',
  'lyra.calm: Sekarang dia tidak sendirian. Ada kamu.']
};

/* ---------------------------------------------------------------- data */
const CHARS = {
  lyra: { name: 'LYRA', color: '#9fd0ff', voice: [880, 'sine'], side: 'R',
    look: { skin: '#fbe3d6', hair: '#c9c8ff', style: 'long', eye: '#3a7aff', cloth: '#f4f6ff', cloth2: '#4a6aff', glow: 1 },
    bio: 'Putri Naga Cahaya dari Istana Azure. Tangannya tidak pernah memegang senjata: cahayanya menyembuhkan, dan hanya cahaya itu yang bisa menutup Gerbang Hitam. Dua ratus tahun lalu ia berangkat bersama Pangeran Lux. Sekarang ia menemani SAM dengan sisa cahayanya, dan tetap tertawa seperti dulu.' },
  lux: { name: 'LUX', color: '#5aa8ff', voice: [360, 'triangle'], side: 'R',
    look: { skin: '#2a3150', hair: '#141c38', style: 'hood', eye: '#9fd0ff', cloth: '#141c38', cloth2: '#5aa8ff' },
    bio: 'Pangeran Naga Biru dari Istana Azure. Bertarung dengan tongkat, perisai, dan Rantai Cahaya. Tameng Lyra, dan Lyra adalah cahayanya. Janjinya: kita pergi bersama, kita pulang bersama.' },
  veyra: { name: 'VEYRA', color: '#ff4a5a', voice: [170, 'sawtooth'], side: 'R',
    look: { skin: '#e8c0b0', hair: '#1a1420', style: 'long', eye: '#ff2a3a', cloth: '#140c12', cloth2: '#b0182a' },
    bio: 'Raja Naga, Sang Algojo Merah. Dua ratus tahun lalu ia membuka Gerbang Hitam, memanggil pasukan bayangan, dan membakar Desa Utara. Rantai yang melilit tubuhnya bukan miliknya.' },
  anak: { name: 'ANAK DESA UTARA', color: '#ffd08a', voice: [760, 'square'], side: 'R', npc: 1,
    look: { skin: '#f6d0aa', hair: '#3a2a20', style: 'short', eye: '#6a4a2a', cloth: '#7a5a3a', child: 1 } },
  utusan: { name: 'UTUSAN ISTANA', color: '#a0b4d8', voice: [300, 'triangle'], side: 'R', npc: 1,
    look: { skin: '#e0b890', hair: '#2a2a3a', style: 'helm', eye: '#4a4a5a', cloth: '#2a3a6a', cloth2: '#c8d0e0' } },
  pedagang: { name: 'PEDAGANG BERTUDUNG', color: '#c8a0ff', voice: [420, 'triangle'], side: 'R', npc: 1,
    look: { skin: '#b89078', hair: '#3a1a5a', style: 'hood', eye: '#ffe27a', cloth: '#4a2a78', cloth2: '#ffd060', glow: 1 } },
  ibutoko: { name: 'IBU PENJAGA TOKO', color: '#ffc8a0', voice: [520, 'triangle'], side: 'R', npc: 1,
    look: { skin: '#e8c098', hair: '#6a4a3a', style: 'bun', eye: '#5a3a2a', cloth: '#8a5a4a', cloth2: '#e8d8b0', old: 1 } },
  pendeta: { name: 'PENDETA KLAN NAGA', color: '#b8d0ff', voice: [260, 'triangle'], side: 'R', npc: 1,
    look: { skin: '#d8b8a0', hair: '#e8e4e0', style: 'bald', eye: '#8ab8ff', cloth: '#3a4a7a', cloth2: '#c8d8ff', beard: 1, old: 1 } }
};
for (const k in CHARS) if (!D.chars[k]) D.chars[k] = CHARS[k];

const LORE = {
  u3_promise: ['Janji di Istana Azure', 'Kita pergi bersama, kita pulang bersama. Diucapkan Pangeran Lux kepada Putri Lyra pada malam Desa Utara terbakar, dua ratus tahun lalu.'],
  u3_north: ['Desa Utara', 'Desa di lembah utara yang dibakar pasukan Veyra dalam satu malam. Satu anak selamat dan disembuhkan cahaya Lyra. Kelak ia membangun desa baru di atas reruntuhannya: Lereng Hening.'],
  u3_chain: ['Rantai Cahaya', 'Sihir Pangeran Naga Biru. Rantai yang dulu menahan Lyra dengan lembut di pasar perbatasan kelak melilit Raja Naga di dalam Gerbang Hitam.'],
  u3_light: ['Cahaya Putri Naga', 'Cahaya Lyra menyembuhkan dan menutup gerbang. Veyra tahu sisi lainnya: cahaya yang sama bisa membuka gerbang dari luar.'],
  u3_gate: ['Gerbang Hitam', 'Pintu ke Jurang yang dibuka Veyra untuk memanggil pasukan bayangan. Di baliknya, kata arsip, ada lapar yang lebih tua dari Veyra. Gerbang ini hanya bisa ditutup dari dalam.'],
  u3_history: ['Sejarah yang Keliru', 'Sejarah menulis bahwa sepuluh naga menyegel Raja Naga. Kenyataannya, Lux menahan Veyra dari dalam dan Lyra menutup gerbang dari luar. Sepuluh pasak Perjanjian Fajar dibangun di atas segel mereka, dan Juru Hapus menghapus dua nama itu bersama nama Vorthak.'],
  u3_shadow: ['Bayangan Veyra', 'Makhluk tanpa darah dan tanpa bayangan sendiri. Mereka keluar dari retakan Gerbang Hitam setiap kali segelnya melemah.'],
  u3_blood: ['Darah Lereng Hening', 'Anak terakhir Desa Utara adalah kakek buyut SAM. Sisa cahaya Lyra mengalir di darah keturunannya.'],
  u3_veyra: ['Veyra, Raja Naga', 'Raja Naga yang membuka Gerbang Hitam, dijuluki Sang Algojo Merah. Ia ingin menguasai dunia, dan untuk itu ia butuh satu hal: cahaya Putri Naga.'],
  u3_stakes: ['Pasak di Atas Segel', 'Sepuluh pasak Perjanjian Fajar dibangun di atas segel Lyra. Setiap naga yang mati melemahkan pasaknya, dan rantai di Gerbang Hitam ikut mengendur.'],
  u3_end: ['Rantai yang Masih Ditarik', 'Gerbang Hitam retak tapi belum terbuka. Di dalamnya seseorang masih memegang ujung rantai. SAM, SYA, dan Lyra berjanji menjemputnya pulang.']
};
for (const k in LORE) if (!D.lore[k]) D.lore[k] = { t: LORE[k][0], x: LORE[k][1] };
if (!D.bosses.veyra) D.bosses.veyra = { t: 'Veyra, Raja Naga', x: 'Ia membuka Gerbang Hitam dua ratus tahun lalu dan membakar Desa Utara. Di mulut gerbang ia jatuh berlutut, lalu terseret kembali ke dalam: bukan oleh pedang SAM, tetapi oleh rantai yang masih ditarik dari dalam.' };
for (const k in SC) if (!D.scenes[k]) D.scenes[k] = SC[k];

const MEMS = [null, 'Jangan Pergi', 'Satu Langkah di Belakangmu', 'Desa yang Hancur', 'Kamu Tidak Harus Melindungiku', 'Pengalaman yang Tak Ingin Diulang', 'Surat dari Istana',
  'Pasar Kota Perbatasan', 'Mimpi Buruk Lyra', 'Luka Lyra yang Cukup Parah', 'Pertarungan yang Tertunda', 'Satu Langkah Lebih Depan', 'Saat yang Ditunggu-tunggu'];
const RELICS = [
  ['m1', 'Lencana Gerbang Azure', 'Lencana perak berukir gerbang istana. Dingin, seperti malam sebelum perjalanan.', '#9fc8ff'],
  ['m2', 'Serpihan Perisai Biru', 'Sekeping perisai cahaya yang mengeras. Dulu dipasang untuk melawan sebutir batu.', '#5aa8ff'],
  ['m3', 'Burung Kayu Desa Utara', 'Ukiran tangan anak kecil. Di sayapnya ada bintang bersudut miring.', '#d8a070'],
  ['m4', 'Tanduk Bayangan Kecil', 'Sisa monster bayangan pertama. Pertengkaran pertama mereka terjadi setelahnya.', '#a07ac8'],
  ['m5', 'Jubah Biru yang Lapuk', 'Ditinggalkan di gua, karena gua itu sekarang milik mereka.', '#4a6ab8'],
  ['m6', 'Surat Istana yang Dirobek', 'Perintah pulang tanpa Lyra. Dirobek di depan utusannya.', '#e8dcc0'],
  ['m7', 'Batu Safir Sakti', 'Hadiah ibu penjaga toko. Batu ini menyimpan cahaya.', '#3a8aff'],
  ['m8', 'Lentera Jaga Malam', 'Lux selalu memastikan Lyra tidur lebih dulu.', '#ffd27a'],
  ['m9', 'Taring Serigala Bayangan', 'Taring yang melukai bahu Lyra. Hancur jadi abu saat disentuh cahaya.', '#c8c8d8'],
  ['m10', 'Tali Restu Pendeta', 'Janji tanpa cincin: setelah ini selesai, kita menikah.', '#ffb0c8'],
  ['m11', 'Peta Bintang Terakhir', 'Langit malam sebelum Gerbang Hitam. Lux menatap gerbang lebih lama daripada bintang.', '#b8c8ff'],
  ['m12', 'Mata Rantai Cahaya', 'Satu mata rantai yang menghitam. Ujung yang lain masih dipegang seseorang.', '#ff4a5a'],
  ['x_star', 'Ukiran Bintang Miring', 'Penanda di atas reruntuhan Desa Utara.', '#ffe08a'],
  ['x_pita', 'Pita Biru Cadangan', 'Pita kedua yang tidak pernah diambil. "Dia suka menghilangkan barang."', '#6aa8ff'],
  ['x_hunt', 'Lencana Pemburu Bayangan', 'Untuk yang mengalahkan 30 bayangan Veyra.', '#ff6a7a'],
  ['x_all', 'Kenangan Utuh', 'Dua belas kenangan, satu janji.', '#ffffff']
];
const RELN = {}; for (const r of RELICS) RELN[r[0]] = r[1];

/* the six chapters: the story map, the gameplay goal and the shadow squad of each */
const pg = () => SAVE.prog | 0;
const ltDone = () => { try { if (SS().end) return true; const c = SAVE.cleared || {}; for (const k in c) if (c[k] && c[k][6]) return true; } catch (e) {} return false; };
const CHS = [null,
  { t: 'Pita yang Tidak Pernah Lepas', st: 10, loc: 'Whispering Glade', goal: 'Kalahkan pasukan bayangan Veyra di Whispering Glade.', need: () => pg() >= 2, needTx: 'Tamatkan The Last Tear Bab I (Greenwood Forest).',
    w1: [['shade', 3]], w2: [['lead', 'Bayangan Bertudung'], ['shade', 2]], A: 1, B: 2,
    b1: ['lyra', 'Itu mereka. Bayangan yang tidak punya bayangan.', 'fear'], b2: ['lyra', 'Yang bertudung itu pemimpinnya. Hati-hati, Sam!', 'serious'] },
  { t: 'Desa di Bawah Desa', st: 25, loc: 'Snowdrift Pass', goal: 'Bersihkan reruntuhan Desa Utara dari bayangan.', need: () => pg() >= 3, needTx: 'Tamatkan The Last Tear Bab II (Forgotten Cave).',
    w1: [['shade', 4]], w2: [['lead', 'Penjaga Reruntuhan'], ['shade', 2]], A: 3, B: 4,
    b1: ['lyra', 'Di bawah salju ini... dulu ada rumah-rumah.', 'sad'], b2: ['sam', 'Yang besar itu menjaga sesuatu di bawah salju.', 'serious'] },
  { t: 'Surat yang Dirobek', st: 11, loc: 'Mossy Hollow', goal: 'Kalahkan Utusan Bayangan di Mossy Hollow.', need: () => pg() >= 4, needTx: 'Tamatkan The Last Tear Bab III (Burning Village).',
    w1: [['shade', 4]], w2: [['lead', 'Utusan Bayangan'], ['shade', 2]], A: 5, B: 6,
    b1: ['sya', 'Hujannya tidak mengenai mereka. Mereka bukan makhluk hidup.', 'serious'], b2: ['lyra', 'Segel istana di dadanya... Jangan biarkan dia kabur!', 'angry'] },
  { t: 'Pasar Kota Perbatasan', st: 12, loc: 'Goblin Trail', goal: 'Usir perampok goblin dan selamatkan kereta pedagang.', need: () => pg() >= 5, needTx: 'Tamatkan The Last Tear Bab IV (Frozen Mountain).',
    w1: [['gob', 5]], w2: [['boss', 'Kepala Perampok'], ['gob', 2]], A: 7, B: 8,
    b1: ['lyra', 'Goblin perampok! Kali ini aku ikut melawan!', 'angry'], b2: ['lyra', 'Kepala perampoknya datang. Ayo, Sam!', 'serious'] },
  { t: 'Gema Raja Naga', st: 46, loc: 'Hall of Whispers', goal: 'Hadapi Gema Veyra di Hall of Whispers.', need: ltDone, needTx: 'Tamatkan The Last Tear.',
    w1: [['shade', 5]], w2: [['lead', 'Gema Veyra'], ['shade', 2]], A: 9, B: 10, nm: 'Taring Bayangan',
    b1: ['lyra', 'Mereka mengincarmu, Sam. Jangan jauh-jauh dariku!', 'fear'], b2: ['veyra', 'Anak bintang... kemarilah.', 'smile'] },
  { t: 'Satu Langkah Lebih Depan', st: 45, loc: 'Twilight Gate', goal: 'Tembus Twilight Gate, lalu kalahkan Veyra di Gerbang Hitam.', need: ltDone, needTx: 'Tamatkan The Last Tear.',
    w1: [['shade', 5]], w2: [['lead', 'Penjaga Gerbang Hitam'], ['shade', 3]], A: 11, B: 12, duel: 1,
    b1: ['lyra', 'Gerbangnya sudah dekat. Aku bisa merasakannya.', 'serious'], b2: ['sya', 'Satu penjaga lagi. Setelah itu, gerbangnya.', 'serious'] }
];
U3.CHS = CHS;

const MYST = [
  { q: 'Apa hubungan SAM dengan sejarah naga?', a: 'SAM adalah keturunan anak terakhir Desa Utara yang disembuhkan cahaya Lyra. Sisa cahaya itu mengalir di darahnya.', at: 2 },
  { q: 'Apakah sejarah yang dikenal benar?', a: 'Tidak. Sepuluh naga hanya membangun pasak di atas segel yang dibuat Lux dan Lyra, lalu nama keduanya dihapus.', at: 4 },
  { q: 'Mengapa Veyra mencari kekuatan tertentu?', a: 'Cahaya Putri Naga yang menutup Gerbang Hitam juga bisa membukanya dari luar. Sisanya ada pada Lyra dan pada darah SAM.', at: 5 },
  { q: 'Apa yang terjadi setelah Gerbang Hitam?', a: 'Lux mengikat Veyra dengan Rantai Cahaya, mendorong Lyra keluar, dan tetap tinggal di dalam. Ia masih memegang rantainya.', at: 6 },
  { q: 'Kekuatan naga dan takdir SAM', a: 'Cahaya di darah SAM bisa menutup gerbang, atau membukanya. Pilihannya ada di tangannya. (Bersambung)', at: 6 }
];
const RELS = [
  { a: 'sam', b: 'sya', t: 'Pergi dan pulang bersama', x: 'SYA berjalan di samping SAM. Di depan Gerbang Hitam, Lyra melihat mereka dan teringat sesuatu.', at: 0 },
  { a: 'lyra', b: 'lux', t: 'Kekasih yang berjanji', x: 'Lux adalah tameng Lyra, Lyra adalah cahaya Lux. "Kita pergi bersama, kita pulang bersama."', at: 1 },
  { a: 'sam', b: 'lyra', t: 'Pemandu dan penjaga', x: 'Lyra menemani SAM sejak awal. Alasannya baru terungkap: SAM keturunan anak yang dulu ia selamatkan.', at: 2 },
  { a: 'bian', b: 'lux', t: 'Pedagang dan pembeli', x: 'Bian menjual pita biru yang masih dipakai Lyra. Pita kedua masih ia simpan.', at: 4 },
  { a: 'veyra', b: 'sam', t: 'Pemburu dan yang diburu', x: 'Veyra menginginkan cahaya di darah SAM untuk membuka Gerbang Hitam dari luar.', at: 5 },
  { a: 'lux', b: 'veyra', t: 'Penjaga dan tahanan', x: 'Di dalam Gerbang Hitam, Lux menahan Veyra dengan Rantai Cahaya. Ujung rantainya masih ia pegang.', at: 6 }
];
const SQ = [
  { id: 'all', t: 'Dua Belas Kenangan', x: 'Buka semua kenangan Lux & Lyra.', at: 0, rw: 'x_all' },
  { id: 'hunt', t: 'Pemburu Bayangan', x: 'Kalahkan 30 bayangan Veyra di Babak Ketiga. Bab yang sudah selesai boleh diulang.', at: 1, rw: 'x_hunt' },
  { id: 'grave', t: 'Untuk yang Tidak Sempat Dikubur', x: 'Pasang penanda di atas reruntuhan Desa Utara.', at: 2, scene: 'u3_grave', rw: 'x_star' },
  { id: 'pita', t: 'Pita Kedua', x: 'Temui Bian. Ia masih menyimpan sesuatu dari dua ratus tahun lalu.', at: 4, scene: 'u3_bian2', rw: 'x_pita' }
];

/* ---------------------------------------------------------------- save */
function U() { let u = SAVE.u3; if (!u || typeof u !== 'object' || Array.isArray(u)) u = SAVE.u3 = {};
  u.v = 1; for (const k of ['done', 'ph', 'mem', 'rel', 'sq', 'nt']) if (!u[k] || typeof u[k] !== 'object' || Array.isArray(u[k])) u[k] = {};
  u.k = Math.max(0, u.k | 0); u.dl = Math.max(0, u.dl | 0); return u; }
const save = () => { try { saveGame(); } catch (e) {} };
const nDone = () => { const u = U(); let n = 0; for (let i = 1; i <= 6; i++) if (u.done[i]) n++; return n; };
const nMem = () => { const u = U(); let n = 0; for (let i = 1; i <= 12; i++) if (u.mem['m' + i]) n++; return n; };
const nRel = () => { const u = U(); return RELICS.filter(r => u.rel[r[0]]).length; };
const avail = n => { const c = CHS[n]; if (!c) return false; try { if (!c.need()) return false; } catch (e) { return false; } return n === 1 || !!U().done[n - 1]; };
const open = () => avail(1) || nDone() > 0;
const nextCh = () => { for (let n = 1; n <= 6; n++) if (!U().done[n]) return n; return 0; };
U3.U = U; U3.avail = avail;
const note = (t, s, ic) => { try { UI.note('info', { t, s, ic: ic || 'scroll' }); } catch (e) {} };
const playQ = ids => { let p = Promise.resolve(); for (const id of ids) p = p.then(() => D.scenes[id] ? VN.play(id) : null); return p; };
const giveRel = (id, quiet) => { const u = U(); if (u.rel[id]) return false; u.rel[id] = 1; if (!quiet) note(T2('New relic', 'Relik baru') + ': ' + RELN[id], T2('Act Three relics', 'Relik Babak Ketiga'), 'crown'); return true; };
const giveMem = k => { const u = U(); try { const m = SS().meet; m.lyra = 1; m.lux = 1; if (+k.slice(1) >= 8) m.veyra = 1; } catch (e) {} if (u.mem[k]) return; u.mem[k] = 1; if (nMem() >= 12 && !u.sq.allN) { u.sq.allN = 1; note(T2('All twelve memories', 'Dua belas kenangan terbuka'), T2('Claim "Kenangan Utuh" in Side Quests.', 'Ambil "Kenangan Utuh" di Misi.'), 'crown'); } };

/* ---------------------------------------------------------------- portraits
   Veyra: the 8-expression sheet the user sent (cut to the VN bust size of SAM).
   Lyra: the existing 5x2 atlas of her companion module (her design is unchanged).
   Lux: a plain silhouette placeholder until his design exists. */
const MY = new Map(), LZ = new Map();
{ const g0 = EXS.cache.get.bind(EXS.cache), s0 = EXS.cache.set.bind(EXS.cache);
  EXS.cache.get = function (k) { let c = MY.get(k); if (!c) { const f = LZ.get(k); if (f) { c = f(); MY.set(k, c); } } return c || g0(k); };
  EXS.cache.set = function (k, v) { return MY.has(k) || LZ.has(k) ? EXS.cache : s0(k, v); }; }
/* frames are cut the first time a scene asks for them (no memory used outside the story) */
function addSheet(id, n, w, h, make, map) { for (let i = 0; i < n; i++) LZ.set(id + '|' + i, () => { const c = make(i); c.xs = 1; c.cell = 'c' + i; return c; });
  const use = {}; for (const ex in map) use[ex] = 'c' + map[ex];
  EXS.chars[id] = { set: 'U3', w, h, y: 0, cells: Array.from({ length: n }, (_, i) => 'c' + i), use };
  try { if (VN.active && VN.slots) for (const k of ['L', 'R']) if (VN.slots[k] && VN.slots[k].id === id) VN.draw(k, 1); } catch (e) {} }
const mkC = (w, h) => { const c = DOC.createElement('canvas'); c.width = w; c.height = h; return c; };
const cut = (im, sx, sy, w, h) => { const c = mkC(w, h), x = c.getContext('2d'); x.imageSmoothingEnabled = true; try { x.imageSmoothingQuality = 'high'; } catch (e) {} x.drawImage(im, sx, sy, w, h, 0, 0, w, h); return c; };
const loadImg = src => new Promise((res, rej) => { const im = new Image(); im.onload = () => res(im); im.onerror = rej; im.src = src; });
const once = f => { let p = null; return () => p || (p = f()); };
const EXV = { normal: 0, shy: 0, smile: 1, grin: 1, confident: 1, love: 1, closed: 2, calm: 2, sleepy: 2, surprised: 3, confused: 3, fear: 3, angry: 4, hurt: 5, sad: 5, cry: 5, disappointed: 5, happy: 6, laugh: 6, serious: 7 };
const EXL = { normal: 8, calm: 8, confident: 8, serious: 8, smile: 6, grin: 0, laugh: 0, happy: 9, love: 9, shy: 1, sad: 2, cry: 2, hurt: 2, disappointed: 2, angry: 3, surprised: 4, fear: 4, sleepy: 5, closed: 5, confused: 7 };
X.STORYART.add(once(() => loadImg(U3_VEYRA_VN).then(im => addSheet('veyra', 8, 171, 142, i => cut(im, i * 171, 0, 171, 142), EXV)).catch(e => console.warn('[U3] veyra portraits', e))));
/* Lyra in the story: the 8-expression sheet the user sent (her chibi atlas stays for the companion and tutorial) */
const EXL2 = { normal: 0, smile: 1, calm: 1, shy: 1, love: 1, sleepy: 1, closed: 1, grin: 2, confident: 2, surprised: 3, fear: 3, angry: 4, sad: 5, cry: 5, hurt: 5, confused: 5, happy: 6, laugh: 6, serious: 7, disappointed: 7 };
X.STORYART.add(once(() => loadImg(U3_LYRA_VN).then(im => addSheet('lyra', 8, 256, 213, i => cut(im, i * 256, 0, 256, 213), EXL2)).catch(e => console.warn('[U3] lyra portraits', e))));
function luxPlaceholder() { const w = 171, h = 188, c = mkC(w, h), x = c.getContext('2d');
  const body = () => { x.beginPath(); x.ellipse(86, 64, 26, 30, 0, 0, Math.PI * 2); x.moveTo(72, 90); x.lineTo(100, 90); x.lineTo(108, 106); x.quadraticCurveTo(158, 114, 166, 188); x.lineTo(6, 188); x.quadraticCurveTo(14, 114, 64, 106); x.closePath(); };
  x.save(); x.shadowColor = 'rgba(90,168,255,.95)'; x.shadowBlur = 10; const g = x.createLinearGradient(0, 20, 0, h); g.addColorStop(0, '#1e2c56'); g.addColorStop(1, '#090f22'); x.fillStyle = g; body(); x.fill(); x.restore();
  x.fillStyle = '#0d1530'; x.fillRect(138, 34, 6, 154);
  const rg = x.createRadialGradient(141, 28, 1, 141, 28, 22); rg.addColorStop(0, 'rgba(220,240,255,1)'); rg.addColorStop(.3, 'rgba(120,190,255,.85)'); rg.addColorStop(1, 'rgba(90,168,255,0)'); x.fillStyle = rg; x.fillRect(116, 4, 50, 50);
  x.fillStyle = 'rgba(170,215,255,.85)'; x.fillRect(74, 64, 8, 2); x.fillRect(92, 64, 8, 2);
  return c; }
{ const map = {}; for (const k of Object.keys(EXL)) map[k] = 0; addSheet('lux', 1, 171, 188, luxPlaceholder, map); }
/* Lux in the story: the 8-expression sheet the owner sent (2026-12-12). The hooded placeholder above only shows until it is decoded, or if it fails. */
const EXLUX = { normal: 0, serious: 0, calm: 2, smile: 1, confident: 2, closed: 1, sleepy: 5, grin: 6, happy: 6, laugh: 6, surprised: 3, fear: 3, confused: 3, angry: 4, hurt: 4, sad: 5, cry: 5, disappointed: 5, shy: 7, love: 7 };
X.STORYART.add(once(() => loadImg(U3_LUX_VN).then(im => addSheet('lux', 8, 256, 213, i => cut(im, i * 256, 0, 256, 213), EXLUX)).catch(e => console.warn('[U3] lux portraits', e))));

/* a 16x16 menu icon: a crimson chain link with a blue spark */
const ICON = (() => { const c = mkC(16, 16), x = c.getContext('2d'), P = (col, pts) => { x.fillStyle = col; for (const [a, b, w2, h2] of pts) x.fillRect(a, b, w2 || 1, h2 || 1); };
  P('#2a0a12', [[2, 4, 7, 7], [7, 5, 7, 7]]); P('#c8283c', [[3, 4, 5, 1], [2, 5, 1, 5], [8, 5, 1, 5], [3, 10, 5, 1], [8, 5, 5, 1], [7, 6, 1, 5], [13, 6, 1, 5], [8, 11, 5, 1]]);
  P('#ff7a8a', [[3, 4, 2, 1], [8, 5, 2, 1]]); P('#2a0a12', [[3, 5, 5, 5]]); P('#9fd0ff', [[11, 1, 1, 3], [10, 2, 3, 1]]); P('#ffffff', [[11, 2]]);
  try { return c.toDataURL(); } catch (e) { return ''; } })();

/* ---------------------------------------------------------------- chapter runs
   A chapter is played on its story map (a world map used as the backdrop).
   - The map's own enemies are rescaled to the player's power, so a chapter fits
     wherever the player is in the game, and the map gives no clear credit,
     no chests and no first-clear rewards (no progression skip).
   - Two waves of Veyra's shadows appear near the player; the second has a leader.
   - The first time, a memory of Lux & Lyra plays between the two waves.
   - Beating the leader's wave ends the chapter with the usual victory pose. */
const TYPES = { shade: ['assassin', 'shade'], lead: ['shadowmaster', 'lead'], gob: ['goblin', 'gob'], boss: ['orc', 'bossm'] };
const HP = { g: 3.2, gc: 5.5, mini: 26, boss: 45, shade: 5, gob: 3.6, lead: 38, bossm: 30 };
const DM = { g: .06, gc: .075, mini: .1, boss: .11, shade: .075, gob: .065, lead: .11, bossm: .1 };
const me = () => (G.players || []).find(q => q && q.alive) || (G.players || [])[0];
function norm(e, kind) { const p = me(); if (!e || !p || !p.s) return; const c = e.c || {};
  const k = kind || (c.boss ? 'boss' : c.mini ? 'mini' : /_c$/.test(e.type || '') ? 'gc' : 'g');
  const atk = Math.max(8, +p.s.atk || 12), hp = Math.max(60, +p.s.maxHp || 120), big = k === 'mini' || k === 'boss' || k === 'lead' || k === 'bossm';
  e.maxHp = e.hp = Math.max(10, Math.round(atk * (HP[k] || 3.2) * (.92 + Math.random() * .16)));
  e.dmg = Math.max(3, Math.round(hp * (DM[k] || .06)));
  e.poiseMax = e.poise = Math.round(e.maxHp * (big ? .14 : .3));
  const lv = SAVE.lvl | 0, xp = { g: 4 + lv, gc: 7 + lv * 1.5, mini: 40 + lv * 6, boss: 80 + lv * 10, shade: 6 + lv * 1.5, gob: 4 + lv, lead: 60 + lv * 8, bossm: 50 + lv * 6 }[k] || 5;
  e.c = Object.assign({}, c, { exp: Math.round(xp), gold: { g: 2, gc: 4, mini: 30, boss: 60, shade: 4, gob: 3, lead: 45, bossm: 35 }[k] || 2 });
  e.u3n = k; }
function spot(p, side, d) { const L = G.lvl, maxX = (L.w || 40) * 16 - 24, room = s => s > 0 ? maxX - p.x : p.x - 24;
  if (room(side) < d * .9 && room(-side) > room(side)) side = -side;
  for (const m of [1, .6, 1.5, -1, -.6, -1.5]) { const x = Math.max(24, Math.min(maxX, p.x + side * d * m)); let gy = null;
    try { if (SOLID(tileAt(Math.floor(x / 16), Math.floor((p.y - 24) / 16)))) continue; gy = groundBelow(x, p.y - 24); } catch (e) {}
    if (gy != null && gy - p.y < 96 && gy - p.y > -48) return [x, gy]; }
  return [p.x + side * 20, p.y]; }
function arrive(x, y) { try { ring(x, y - 12, 'big'); } catch (e) {}
  try { const col = (typeof PC !== 'undefined' && (PC.vydark || PC.vyblood)) || null; if (col) for (let i = 0; i < 10; i++) pt(x + rnd(-8, 8), y - rnd(2, 22), rnd(-.6, .6), rnd(-1.4, -.3), rndi(16, 26), col, 1, -.02, 1); } catch (e) {} }
/* enemy art is only kept for the enemies of the current map: bake the squad's art a little every frame first */
function needArts(ch) { const s = new Set(); for (const w of [ch.w1, ch.w2]) for (const [k] of w) { const c = ENEMY[TYPES[k][0]]; if (c && c.art) s.add(c.art); } return [...s]; }
function bake(r) { try { if (typeof ESHEET === 'undefined') return true; const t0 = performance.now();
    if (!r.arts) r.arts = needArts(CHS[r.n]);
    while (r.arts.length) { const k = r.arts[0]; if (ESHEET[k]) { r.arts.shift(); r.job = null; continue; }
      if (!r.job) r.job = enemyArtJob(k); while (performance.now() - t0 < 6) { if (bakeStep(r.job, 24)) { ESHEET[k] = sheetOf(r.job); r.job = null; r.arts.shift(); break; } }
      if (performance.now() - t0 >= 6) return false; }
    return true; } catch (e) { console.warn('[U3] bake', e); return true; } }
function spawnSquad(list, ch) { const p = me(), out = []; if (!p) return out; let side = Math.random() < .5 ? 1 : -1, i = 0;
  for (const [k, a] of list) { const n = typeof a === 'number' ? a : 1, nm = typeof a === 'string' ? a : null, [type, kind] = TYPES[k];
    for (let j = 0; j < n; j++, i++) { side = -side; const [x, y] = spot(p, side, 72 + (i % 3) * 28 + Math.random() * 18); let e;
      try { e = spawnEnemy(type, x, y - 2); } catch (er) { console.warn('[U3] spawn', er); continue; }
      norm(e, kind); e.u3 = k; e.c.n = nm || (k === 'gob' ? 'Perampok Goblin' : ch.nm || 'Bayangan Veyra');
      if (k === 'shade') e.c.elite = '#c8304a'; else if (k === 'lead') e.c.elite = '#ff2a48'; else if (k === 'boss') e.c.elite = '#ffb040';
      e.face = p.x < x ? -1 : 1; e.act = true; e.cd = 30 + j * 14; arrive(x, y); out.push(e); } }
  try { AU.sfx('boom'); G.shake = Math.max(G.shake | 0, 4); } catch (e) {}
  return out; }
const bark = b => { try { if (b) X.BARK.show(b[0], b[1], b[2]); } catch (e) {} };
function clearRest() { try { for (const e of G.enemies) if (e.st !== 'dead' && !e.u3) { try { ring(e.x, e.y - 10, 'white'); } catch (er) {} }
    G.enemies = G.enemies.filter(e => e.st === 'dead' || e.u3); for (const s of G.shots || []) if (s.from === 'e') s.life = 0; if (G.zones) G.zones.length = 0;
    if (G.boss && !G.boss.u3 && G.enemies.indexOf(G.boss) < 0) G.boss = null; } catch (e) {} }

function start(n) { const ch = CHS[n], u = U(); if (!ch) return;
  if (G.lvl || VN.active) return;
  if (typeof NET !== 'undefined' && NET.on) { UI.toast(T2('Act Three', 'Babak Ketiga'), T2('Story chapters are played solo. Leave the online room first.', 'Bab cerita dimainkan solo. Keluar dari room online dulu.')); return; }
  if (!avail(n)) { UI.toast(T2('Locked', 'Terkunci'), ch.needTx); return; }
  if (n === 6 && u.ph[6] === 'duel' && !u.done[6]) { duel(); return; }
  const first = !u.done[n];
  const go = () => { if (G.lvl) return; U3.run = { n, st: ch.st, first, ph: 'arrive', t: 0, L: null, sq: [] };
    G.coop = false; try { IN.coop = false; } catch (e) {} try { DS4._tgt = ch.st; } catch (e) {} try { if (W.X2 && X2.bridge) X2.bridge(); } catch (e) {}
    startLevel(ch.st); };
  if (first) playQ(['u3_c' + n + '_in']).then(go); else go(); }
U3.start = start;

function pre() { const r = U3.run; if (!r || !G.lvl || G.lvl.i !== r.st) return;
  if (r.L !== G.lvl) { r.L = G.lvl; r.ph = 'arrive'; r.t = 0; r.sq = []; r.won = 0; r.fin = 0; r.arts = null; r.job = null; G.lvl._rb = 1; G.lvl._u3 = 1; try { if (G.chests) G.chests.length = 0; } catch (e) {} }
  if (G.state !== 'play') return;
  for (const e of G.enemies) if (!e.u3n && e.st !== 'dead') norm(e); }
function post() { const r = U3.run; if (!r || !G.lvl || G.lvl.i !== r.st || r.L !== G.lvl || G.state !== 'play') return;
  const ch = CHS[r.n], u = U(); r.t++;
  for (const e of r.sq) if (!e._u3k && (e.st === 'dead' || G.enemies.indexOf(e) < 0)) { e._u3k = 1; if (e.u3 === 'shade' || e.u3 === 'lead') u.k++; }
  const alive = r.sq.filter(e => !e._u3k).length;
  if (!r.won && G.winT > 0) { G.winT = 0; if (r.ph === 'arrive') r.t = Math.max(r.t, 150); }
  if (r.ph === 'arrive') { if (r.t === 20) bark(['lyra', ch.goal, 'serious']); if (r.t >= 90 && bake(r) && r.t >= 200) { r.sq = spawnSquad(ch.w1, ch); r.ph = 'w1'; bark(ch.b1); } }
  else if (r.ph === 'w1') { if (!alive) { r.ph = 'gap'; r.t = 0; } }
  else if (r.ph === 'gap') { if (r.t >= 40) { if (r.first && !u.mem['m' + ch.A]) { r.ph = 'mem'; VN.play('u3_m' + ch.A).then(() => { giveMem('m' + ch.A); if (U3.run === r) { r.ph = 'w2pre'; r.t = 0; } }); } else { r.ph = 'w2pre'; r.t = 0; } } }
  else if (r.ph === 'w2pre') { if (r.t >= 50) { r.sq = r.sq.concat(spawnSquad(ch.w2, ch)); r.ph = 'w2'; bark(ch.b2); } }
  else if (r.ph === 'w2') { if (!alive) { r.ph = 'won'; r.won = 1; clearRest(); G.winT = 1; } } }
{ const s0 = W.step; if (s0) W.step = function () { try { pre(); } catch (e) { if (!U3.err) { U3.err = 1; console.error('[U3] pre', e); } }
    const r = s0.apply(this, arguments); try { post(); } catch (e) { if (!U3.err2) { U3.err2 = 1; console.error('[U3] post', e); } } return r; }; }
/* the map's own clear (its guard) never ends a chapter, the squad does */
{ const f0 = W.finishLevel; if (f0) W.finishLevel = function () { const r = U3.run;
    if (r && G.lvl && G.lvl.i === r.st) { if (r.won) { if (!r.fin) { r.fin = 1; complete(r); } } else G.winT = 0; return; }
    return f0.apply(this, arguments); }; }
/* the seven story stages keep SAM and SYA; so do the chapters and the duel at the Black Gate */
if (W.VY && VY.story) { const vs0 = VY.story; VY.story = function () { if (U3.run || (U3.duel && W.X2 && X2.ai && X2.ai.u3)) return true; return vs0.apply(this, arguments); }; }

function complete(r) { const ch = CHS[r.n], u = U(), first = !u.done[r.n]; U3.run = null;
  try { if (typeof BOARD !== 'undefined' && BOARD.tally) BOARD.tally(G.stats); } catch (e) {}
  G.state = 'title'; G.lvl = null; G.coop = false; try { AU.music('title'); } catch (e) {} UI.ret = ['title'];
  if (first) giveRel('m' + ch.A);
  if (r.n === 6 && first) { u.ph[6] = 'duel'; save(); U3.tab = 'bab'; UI.show('u3'); playQ(['u3_c6_duel']).then(() => duel()); return; }
  if (!first) { save(); UI.show('u3'); UI.toast(T2('Chapter cleared', 'Bab selesai'), T2('Shadows defeated: ', 'Bayangan dikalahkan: ') + u.k); return; }
  u.done[r.n] = 1; save(); U3.tab = 'bab'; UI.show('u3');
  playQ(['u3_c' + r.n + '_out', 'u3_m' + ch.B]).then(() => { giveMem('m' + ch.B); giveRel('m' + ch.B); save(); checkNew(); try { UI.show('u3'); } catch (e) {} }); }

/* ---------------------------------------------------------------- the duel at the Black Gate (PVP VS AI engine, Veyra as the AI) */
function duel() { const u = U();
  if (typeof NET !== 'undefined' && NET.on) { UI.toast('VEYRA', T2('Leave the online room first.', 'Keluar dari room online dulu.')); return; }
  if (!W.X2 || !X2.aiStart || !HERO.veyra) { afterDuel(); return; }
  const d = u.dl >= 2 ? 1 : 2, who = SAVE.char === 'sya' ? 'sya' : 'sam';
  U3.duel = { d, who }; X2.aiStart(d); if (X2.ai) { X2.ai.me = who; X2.ai.opp = 'veyra'; X2.ai.u3 = 1; } }
U3.duelStart = duel;
if (W.PVP && PVP.result) { const pr0 = PVP.result; PVP.result = function (r) {
    if (U3.duel && W.X2 && X2.ai && X2.ai.u3 && !(typeof NET !== 'undefined' && NET.on)) { const win = !!r && r.w === 0; U3.duel = null;
      try { X2.ai.on = false; X2.ai.u3 = 0; } catch (e) {} G.coop = false; try { IN.coop = false; } catch (e) {} G.lvl = null; G.state = 'title'; try { AU.music('title'); } catch (e) {} UI.ret = ['title'];
      setTimeout(() => { if (win) afterDuel(); else lostDuel(); }, 500); return; }
    return pr0.apply(this, arguments); }; }
function afterDuel() { const u = U(); u.ph[6] = 'done'; u.done[6] = 1; u.dl = 0; save(); U3.tab = 'bab'; UI.show('u3');
  playQ(['u3_c6_out', 'u3_m12', 'u3_epi']).then(() => { giveMem('m11'); giveMem('m12'); giveRel('m12'); save();
    note(T2('Act Three complete', 'Babak Ketiga tamat'), T2('The chain is still pulled from inside. To be continued.', 'Rantai itu masih ditarik dari dalam. Bersambung.'), 'crown'); try { UI.show('u3'); } catch (e) {} }); }
function lostDuel() { const u = U(); u.dl++; save(); U3.tab = 'bab'; UI.show('u3');
  UI.toast('VEYRA', T2('Veyra is still too strong. Try again from Chapter VI.', 'Veyra masih terlalu kuat. Coba lagi dari Bab VI.') + (u.dl >= 2 ? T2(' (duel level lowered)', ' (tingkat duel diturunkan)') : '')); }

/* ---------------------------------------------------------------- leaving a level by the menu ends the run */
{ const sh0 = UI.show; UI.show = function (n) {
    if ((n === 'title' || n === 'map' || n === 'u3' || n === 'x2ai' || n === 'pvp') && !G.lvl) { if (U3.run) U3.run = null; if (U3.duel) U3.duel = null; try { if (W.X2 && X2.ai && X2.ai.u3) { X2.ai.u3 = 0; X2.ai.on = false; G.coop = false; IN.coop = false; } } catch (e) {} }
    const r = sh0.apply(this, arguments); if (n === 'title' || n === 'map') setTimeout(() => { try { checkNew(); } catch (e) {} }, 500); return r; }; }

/* ---------------------------------------------------------------- objective line in the HUD */
{ const hd0 = W.drawHUD; if (hd0) W.drawHUD = function (c) { const res = hd0.apply(this, arguments);
    try { const r = U3.run; if (r && G.lvl && G.lvl.i === r.st && typeof txt === 'function' && G.state === 'play') { const ch = CHS[r.n], al = r.sq.filter(e => !e._u3k).length;
        let s = 'BAB ' + RN[r.n] + ' - '; if (r.ph === 'arrive') s += T2('BEWARE OF THE SHADOWS', 'WASPADA, BAYANGAN MENDEKAT'); else if (r.ph === 'w1') s += T2('DEFEAT THE SHADOWS', 'KALAHKAN BAYANGAN') + ' (' + al + ')';
        else if (r.ph === 'w2') s += T2('DEFEAT THE LEADER', 'KALAHKAN PEMIMPINNYA') + ' (' + al + ')'; else if (r.ph === 'won') s += T2('CLEAR', 'SELESAI'); else s += ch.loc.toUpperCase();
        txt(c, s, G.SW / 2, 30, r.ph === 'won' ? '#ffe27a' : '#ffc8d0', 1, 1); } } catch (e) {} return res; }; }

/* ---------------------------------------------------------------- notifications */
function checkNew() { const u = U(), fresh = []; for (let n = 1; n <= 6; n++) if (avail(n) && !u.done[n] && !u.nt[n]) { u.nt[n] = 1; fresh.push(n); }
  if (!fresh.length) return; save();
  const n = fresh[fresh.length - 1]; note(T2('Act Three · Chapter ', 'Babak Ketiga · Bab ') + RN[n] + T2(' is open', ' terbuka'), CHS[n].t + ' · ' + CHS[n].loc); }
U3.checkNew = checkNew;

/* ---------------------------------------------------------------- talks (NPC dialog that follows the story) */
const TALK = {
  lyra: [
    ['lyra.happy: Hmm? Pita ini? Hadiah dari seseorang. Jangan tanya-tanya, nanti aku malu!', 'sam.confused: Aku belum tanya apa-apa.', 'lyra.shy: ...Pokoknya jangan.'],
    ['lyra.smile: Lencana itu simpan baik-baik, ya. Pemiliknya dulu keras kepala sekali.', 'sam.confused: Kau kenal pemiliknya?', 'lyra.laugh: Hahaha! Mana mungkin! Ayo jalan!'],
    ['lyra.sad: Kakek buyutmu dulu takut gelap.', 'sam.surprised: Apa?', 'lyra.surprised: Eh! Maksudku... anak-anak kan biasanya takut gelap! Iya, begitu!'],
    ['lyra.sad: Terima kasih tidak membaca surat itu, Sam.', 'sam.normal: Itu bukan suratku.', 'lyra.smile: Kamu mirip dia. Keras kepala di tempat yang benar.'],
    ['lyra.calm: Sekarang kamu sudah tahu. Rasanya aneh. Dua ratus tahun aku tertawa supaya tidak ada yang bertanya.', 'sam.serious: Kau tidak harus tertawa di depanku.', 'lyra.smile: Aku tahu. Tapi dia yang minta aku tertawa tanpa takut. Jadi aku latihan.'],
    ['lyra.angry: Kalau dia pulang nanti, aku mau marah dulu. Lama. Baru peluk.', 'sam.smile: Berapa lama?', 'lyra.shy: ...Lima detik. Mungkin tiga.'],
    ['lyra.happy: Kita pergi bersama, kita pulang bersama. Kali ini aku yang memegang tangan kalian berdua.', 'sam.smile: Jangan dilepas.', 'lyra.laugh: Tidak akan!']],
  sya: [
    ['sya.serious: Lyra menyembunyikan sesuatu. Aku tidak akan memaksa. Tapi aku memperhatikan.'],
    ['sya.calm: Tanganmu gemetar waktu menyentuh lencana itu.', 'sam.serious: Aku melihat sesuatu. Seseorang memohon di depan gerbang.', 'sya.serious: Kalau penglihatan itu datang lagi, ceritakan padaku. Jangan disimpan sendiri.'],
    ['sya.sad: Desa di bawah desamu... Sam, kau baik-baik saja?', 'sam.sad: Tidak. Tapi aku masih berdiri.', 'sya.smile: Itu cukup untuk hari ini.'],
    ['sya.serious: Lyra memeluk surat itu seperti memeluk orang.', 'sam.sad: Mungkin memang begitu.'],
    ['sya.calm: Seseorang menunggu dua ratus tahun. Aku bahkan tidak sabar menunggu roti matang.', 'sam.smile: Kau memang tidak sabar.', 'sya.angry: Diam.'],
    ['sya.serious: Setiap naga yang kau bunuh melonggarkan rantainya. Kau akan menyalahkan dirimu. Aku tahu.', 'sam.sad: ...', 'sya.calm: Kalau begitu, salahkan dirimu sambil berjalan. Jangan berhenti.'],
    ['sya.smile: Kalau kita menjemput Lux, siapa yang berjalan di belakang Lyra?', 'sam.smile: Tidak ada. Kali ini kita berjalan berdampingan.']],
  raven: [
    ['raven.normal: Arsip menyebut "Istana Azure". Tidak ada di peta mana pun. Sejarah yang dihapus meninggalkan lubang yang rapi.'],
    ['raven.normal: Arsip menyebut "Istana Azure". Tidak ada di peta mana pun. Sejarah yang dihapus meninggalkan lubang yang rapi.'],
    ['raven.sad: Desa Utara tidak ada di peta Ordo. Mereka tidak membakar arsipnya. Mereka memang tidak pernah menulisnya.'],
    ['raven.serious: Sepuluh naga, sepuluh pasak. Tapi ada catatan kaki tentang "dua cahaya biru" yang masuk lebih dulu. Seseorang mencoretnya.'],
    ['raven.serious: Sepuluh naga, sepuluh pasak. Tapi ada catatan kaki tentang "dua cahaya biru" yang masuk lebih dulu. Seseorang mencoretnya.'],
    ['raven.serious: Juru Hapus yang menghapus nama Vorthak juga menghapus dua nama lain. Sekarang aku tahu nama siapa.'],
    ['raven.calm: Akan kutulis ulang, Nak. Lux dan Lyra. Kali ini dengan tinta yang tidak bisa dihapus.']],
  bian: [['bian.smile: Pedagang tidak memihak, katanya. Tapi pedagang boleh berharap.']]
};
const TALKBG = { lyra: ['camp', 'stars'], sya: ['camp', 'stars'], raven: ['mystery', 'black'], bian: ['mystery', 'temple'] };
function talk(w) { const L = TALK[w]; if (!L || VN.active) return; if (w === 'bian' && nDone() < 4) return;
  const lines = L[Math.min(nDone(), L.length - 1)], bg = TALKBG[w] || ['camp', 'black'];
  D.scenes.u3_talk = ['@bg ' + bg[1], '@music ' + bg[0], '@show sam.normal L', '@show ' + w + '.normal R'].concat(lines);
  playQ(['u3_talk']).then(() => { try { if (UI.cur === 'u3') UI.show('u3'); } catch (e) {} }); }
function sq(id) { const q = SQ.find(x => x.id === id), u = U(); if (!q || u.sq[id] || nDone() < q.at || VN.active) return;
  if (id === 'hunt' && u.k < 30) return; if (id === 'all' && nMem() < 12) return;
  const done = () => { u.sq[id] = 1; giveRel(q.rw); save(); try { UI.show('u3'); } catch (e) {} };
  if (q.scene) playQ([q.scene]).then(done); else done(); }

/* ---------------------------------------------------------------- the Act Three screen */
const BACK = '<button class="ds-x" data-a="back" aria-label="Back"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M10.5 2.5L5 8l5.5 5.5" fill="none" stroke="#f6d98d" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"></path></svg></button>';
const portrait = (id, ex) => { try { return X.portraitURL2(id, ex || 'normal'); } catch (e) { return ''; } };
const NAME = { sam: 'SAM', sya: 'SYA', lyra: 'LYRA', lux: 'LUX', veyra: 'VEYRA', bian: 'BIAN', raven: 'OLD RAVEN' };
function tabBab() { const u = U(); let h = '<div class="u3map">';
  for (let n = 1; n <= 6; n++) { const c = CHS[n], k = u.done[n] ? 'done' : avail(n) ? 'open' : 'lock'; h += `<span class="u3n ${k}"><i>${RN[n]}</i><small>${esc(c.loc)}</small></span>`; }
  h += `<span class="u3n gate ${u.done[6] ? 'done' : ''}"><i>&#9670;</i><small>Gerbang Hitam</small></span></div><div class="u3chs">`;
  for (let n = 1; n <= 6; n++) { const c = CHS[n], dn = !!u.done[n], ok = avail(n), du = n === 6 && u.ph[6] === 'duel' && !dn;
    const st = dn ? `<p class="u3s ok">${T2('Cleared', 'Selesai')} · ${T2('Relics', 'Relik')}: ${esc(RELN['m' + c.A])}, ${esc(RELN['m' + c.B])}</p>` : du ? `<p class="u3s duel">${T2('Veyra waits at the Black Gate.', 'Veyra menunggu di Gerbang Hitam.')}</p>` : ok ? `<p class="u3s new">${T2('Open', 'Terbuka')}</p>` : `<p class="u3s">${esc(c.needTx)}${n > 1 && !u.done[n - 1] ? ' ' + T2('Then clear the chapter before it.', 'Lalu selesaikan bab sebelumnya.') : ''}</p>`;
    const btn = du ? `<button class="pri" data-a="u3duel">${T2('Face Veyra', 'Hadapi Veyra')}</button>` : ok ? `<button class="${dn ? '' : 'pri'}" data-a="u3go:${n}">${dn ? T2('Replay', 'Ulangi') : T2('Start', 'Mulai')}</button>` : `<button disabled>${T2('Locked', 'Terkunci')}</button>`;
    h += `<div class="u3ch ${dn ? 'done' : ok ? 'open' : 'lock'}"><div class="tx"><small>Bab ${RN[n]} · ${esc(c.loc)}</small><b>${esc(c.t)}</b><p>${T2('Goal', 'Tujuan')}: ${esc(c.goal)}</p>${st}</div>${btn}</div>`; }
  return h + '</div>'; }
function tabKen() { const u = U(); let h = `<p class="u3hint">${T2('Memories of Lux & Lyra, two hundred years ago. They open as the chapters are played.', 'Kenangan Lux & Lyra, dua ratus tahun lalu. Terbuka sambil memainkan bab-bab Babak Ketiga.')}</p><ul class="sb-list u3list">`;
  for (let i = 1; i <= 12; i++) { const k = 'm' + i, on = !!u.mem[k], ch = CHS.findIndex(c => c && (c.A === i || c.B === i));
    h += `<li class="${on ? '' : 'lk'}"><div class="tx"><small>Kenangan ${['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'][i]}</small><b>${on ? esc(MEMS[i]) : '???'}</b>${on ? '' : `<p>${T2('Opens in Chapter ', 'Terbuka di Bab ')}${RN[ch]}</p>`}</div>${on ? `<button data-a="u3mem:${k}">${T2('Play', 'Putar')}</button>` : ''}</li>`; }
  return h + '</ul>'; }
function tabRel() { const u = U(); let h = `<p class="u3hint">${T2('Keepsakes without stats: they do not change PvP or Boss Raid.', 'Kenang-kenangan tanpa statistik: tidak mengubah PvP maupun Boss Raid.')} ${nRel()}/${RELICS.length}</p><div class="u3rel">`;
  for (const [id, n, d, col] of RELICS) { const on = !!u.rel[id]; h += `<div class="u3r ${on ? 'on' : ''}" style="--rc:${col}"><i></i><b>${on ? esc(n) : '???'}</b><small>${on ? esc(d) : T2('Not found yet', 'Belum ditemukan')}</small></div>`; }
  return h + '</div>'; }
function tabMisi() { const u = U(), dn = nDone(); let h = `<h3 class="u3h">${T2('Side quests', 'Misi sampingan')}</h3><ul class="sb-list u3list">`;
  for (const q of SQ) { const vis = dn >= q.at; if (!vis) { h += `<li class="lk"><div class="tx"><b>???</b><p>${T2('Opens after Chapter ', 'Terbuka setelah Bab ')}${RN[q.at]}</p></div></li>`; continue; }
    const got = !!u.sq[q.id]; let pr = '', can = !got;
    if (q.id === 'hunt') { pr = ` (${Math.min(30, u.k)}/30)`; can = can && u.k >= 30; } if (q.id === 'all') { pr = ` (${nMem()}/12)`; can = can && nMem() >= 12; }
    h += `<li class="${got ? 'gt' : ''}"><div class="tx"><b>${esc(q.t)}${pr}</b><p>${esc(q.x)}</p><small>${T2('Reward', 'Hadiah')}: ${esc(RELN[q.rw])}</small></div>${got ? `<span class="u3ok">&#10003;</span>` : can ? `<button class="pri" data-a="u3sq:${q.id}">${q.scene ? T2('Go', 'Pergi') : T2('Claim', 'Ambil')}</button>` : ''}</li>`; }
  h += `</ul><h3 class="u3h">${T2('Mysteries', 'Misteri')}</h3><ul class="sb-list u3list">`;
  for (const m of MYST) { const on = dn >= m.at; h += `<li class="${on ? '' : 'lk'}"><div class="tx"><b>${esc(m.q)}</b><p>${on ? esc(m.a) : T2('Not revealed yet.', 'Belum terungkap.')}</p></div></li>`; }
  return h + '</ul>'; }
function tabTokoh() { const dn = nDone(); let h = `<h3 class="u3h">${T2('Bonds', 'Hubungan')}</h3><ul class="sb-list u3list">`;
  for (const r of RELS) { const on = dn >= r.at; h += `<li class="${on ? '' : 'lk'}"><div class="u3pair"><img src="${portrait(r.a)}" alt=""><img src="${portrait(r.b)}" alt=""></div><div class="tx"><small>${NAME[r.a]} &amp; ${on || r.b !== 'lux' ? NAME[r.b] : '???'}</small><b>${on ? esc(r.t) : '???'}</b><p>${on ? esc(r.x) : T2('Not revealed yet.', 'Belum terungkap.')}</p></div></li>`; }
  h += `</ul><h3 class="u3h">${T2('Talk', 'Bicara')}</h3><div class="u3talk">`;
  for (const w of ['lyra', 'sya', 'raven', 'bian']) { if (w === 'bian' && dn < 4) continue; h += `<button data-a="u3talk:${w}"><img src="${portrait(w)}" alt=""><span>${NAME[w]}</span></button>`; }
  return h + '</div>'; }
const TABS = [['bab', 'Chapters', 'Bab'], ['ken', 'Memories', 'Kenangan'], ['rel', 'Relics', 'Relik'], ['misi', 'Quests', 'Misi'], ['tokoh', 'Characters', 'Tokoh']];
UI.S.u3 = function () { const u = U(), tab = U3.tab || 'bab';
  const head = `<div class="u3top"><div class="u3ports"><img class="l" src="${portrait('lyra', 'smile')}" alt=""><img class="x" src="${portrait('lux')}" alt=""><img class="v" src="${portrait('veyra', 'serious')}" alt=""></div><div class="u3tag"><b>Janji di Gerbang Hitam</b><small>${T2('SAM\'s story meets the promise of Lux & Lyra.', 'Kisah SAM bertemu janji Lux & Lyra.')} · ${nDone()}/6 · ${T2('Memories', 'Kenangan')} ${nMem()}/12</small></div></div>`;
  const body = { bab: tabBab, ken: tabKen, rel: tabRel, misi: tabMisi, tokoh: tabTokoh }[tab] || tabBab;
  return `<div class="panel wide u3p"><div class="bar">${BACK}<h2 class="h2i"><img class="hi" src="${ICON}" alt="">${T2('Act Three', 'Babak Ketiga')}</h2></div>${head}<div class="sb-tabs">${TABS.map(([k, en, id]) => `<button class="seg ${k === tab ? 'on' : ''}" data-a="u3tab:${k}">${T2(en, id)}</button>`).join('')}</div><div class="u3body">${body()}</div><div class="row end"><button data-a="back">${T2('Back', 'Kembali')}</button></div></div>`; };
UIX.u3tab = function (k) { U3.tab = k; this.show('u3'); };
UIX.u3go = function (n) { start(+n); };
UIX.u3duel = function () { duel(); };
UIX.u3mem = function (k) { if (!U().mem[k] || VN.active) return; playQ(['u3_' + k]).then(() => { try { if (UI.cur === 'u3') UI.show('u3'); } catch (e) {} }); };
UIX.u3talk = function (w) { talk(w); };
UIX.u3sq = function (id) { sq(id); };
UIX.u3lock = function () { this.toast(T2('Locked', 'Terkunci'), CHS[1].needTx); };

/* ---------------------------------------------------------------- entry points: the mode screen and the title */
const hubHTML = () => { const ok = open(), n = nextCh();
  const sub = !ok ? CHS[1].needTx : n ? `Bab ${RN[n]} · ${CHS[n].t} · ${nDone()}/6` : T2('Complete', 'Tamat') + ` · ${T2('Memories', 'Kenangan')} ${nMem()}/12`;
  return `<button class="rb-hub u3-hub${ok ? '' : ' lk'}" data-a="${ok ? 'go:u3' : 'u3lock'}"><img class="hi" src="${ICON}" alt=""><span><b>${T2('ACT THREE', 'BABAK KETIGA')}</b><small>Janji di Gerbang Hitam · ${esc(sub)}</small></span></button>`; };
const inject = (h, sel, html, where) => { try { const T = DOC.createElement('template'); T.innerHTML = h; const a = T.content.querySelector(sel); if (!a) return h; a.insertAdjacentHTML(where || 'afterend', html); return T.innerHTML; } catch (e) { return h; } };
if (UI.S.map) { const m0 = UI.S.map; UI.S.map = function () { const h = m0.apply(this, arguments); if (typeof h !== 'string') return h; let o = inject(h, '[data-a^="rbsaga"]', hubHTML()); if (o === h) o = inject(h, '.hub', hubHTML(), 'afterbegin'); return o; }; }
if (UI.S.title) { const t0 = UI.S.title; UI.S.title = function () { const h = t0.apply(this, arguments); if (typeof h !== 'string' || !open()) return h; const n = nextCh(), u = U(), fresh = n && avail(n) && !u.done[n];
    const b = `<button class="dsM u3m" data-a="go:u3"><span class="mi"><img class="pi" src="${ICON}" alt=""></span><span class="mt"><b>${T2('Act Three', 'Babak Ketiga')}${fresh ? ' <em class="u3new">' + T2('NEW', 'BARU') + '</em>' : ''}</b><small>${n ? 'Bab ' + RN[n] + ' · ' : T2('Complete', 'Tamat') + ' · '}Janji di Gerbang Hitam</small></span><i class="ch" aria-hidden="true"></i></button>`;
    return inject(h, '[data-a="play"]', b); }; }

/* ---------------------------------------------------------------- debug for the admin console */
U3.dbg = () => { const u = U(); return { done: Object.keys(u.done), mem: nMem(), rel: nRel(), k: u.k, run: U3.run && { n: U3.run.n, ph: U3.run.ph, t: U3.run.t, sq: U3.run.sq.length }, duel: U3.duel }; };
setTimeout(() => { try { checkNew(); } catch (e) {} }, 2500);
console.log('[U3] Babak Ketiga loaded:', Object.keys(SC).length, 'scenes, 6 chapters, 12 memories');
})();
