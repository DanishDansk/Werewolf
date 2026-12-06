"use strict";
/* Language switch. The game is written in English; this file turns each finished screen into
   Indonesian just before it is shown. Text it does not know stays in English. */
const I18N={lang:"en",debug:false,miss:new Set(),out:new Set()};
(function(){
  const ROLE={Werewolf:"Werewolf",Werewolves:"Werewolf",Doctor:"Dokter",Doctors:"Dokter",Seer:"Peramal",Seers:"Peramal",Villager:"Warga",Villagers:"Warga",player:"pemain"};
  const RN="Werewolf|Werewolves|Doctor|Doctors|Seer|Seers|Villager|Villagers|player";
  const SEC=m=>m==="over 100"?"lebih dari 100":m;
  const X={
    // cards
    "Werewolf":"Werewolf","Werewolves":"Werewolf","Doctor":"Dokter","Doctors":"Dokter","Seer":"Peramal","Seers":"Peramal","Villager":"Warga","Villagers":"Warga",
    "Each night, the pack picks one player to kill. It can even be one of its own. By day, blend in.":"Setiap malam, kawanan memilih satu pemain untuk dibunuh. Boleh juga anggota kawanan sendiri. Saat siang, berbaurlah.",
    "Each night, pick one player to protect. You may protect yourself, but never the same player two nights running.":"Setiap malam, pilih satu pemain untuk dilindungi. Kamu boleh melindungi diri sendiri, tetapi tidak boleh pemain yang sama dua malam berturut-turut.",
    "Each night, pick one player and learn whether they are a werewolf.":"Setiap malam, pilih satu pemain dan cari tahu apakah dia werewolf.",
    "No night power. Your night pick is only a hunch and has no effect. Find the wolves by day.":"Tidak punya kekuatan malam. Pilihan malammu hanya firasat dan tidak berpengaruh. Temukan para werewolf saat siang.",
    "Woodcut":"Cukil Kayu","Blood Moon":"Bulan Darah","Tarot":"Tarot",
    // how to play
    "Your card is secret":"Kartumu rahasia",
    "Hold your card to look at it, and never show it to anyone. Werewolves also see who their packmates are. A moderator, if the table has one, sees every card and does not play.":"Tahan kartumu untuk melihatnya, dan jangan tunjukkan kepada siapa pun. Werewolf juga tahu siapa teman sekawanannya. Moderator, kalau ada, melihat semua kartu dan tidak ikut bermain.",
    "At night, everyone taps one name":"Saat malam, semua orang mengetuk satu nama",
    "Werewolves choose a victim, who can be anyone. The Doctor chooses someone to protect. The Seer checks whether one player is a werewolf. Villagers tap a name too, as a hunch, so nobody can tell who has a power.":"Werewolf memilih korban, siapa saja boleh. Dokter memilih satu orang untuk dilindungi. Peramal memeriksa apakah seorang pemain itu werewolf. Warga juga mengetuk satu nama sebagai firasat, supaya tidak ketahuan siapa yang punya kekuatan.",
    "In the morning, the village learns who died":"Saat pagi, desa tahu siapa yang tewas",
    "If the Doctor protected the wolves' victim, nobody dies. A dead player's card is shown to everyone, and they stay quiet for the rest of the game.":"Kalau Dokter melindungi korban werewolf, tidak ada yang tewas. Kartu pemain yang tewas diperlihatkan ke semua orang, dan dia diam sampai permainan selesai.",
    "Talk, accuse, then vote":"Berdiskusi, menuduh, lalu voting",
    "Argue about who the wolves are. When the vote opens, each living player picks someone to throw out. The player with the most votes is out; on a tie, nobody is.":"Perdebatkan siapa werewolf-nya. Saat voting dibuka, setiap pemain yang masih hidup memilih satu orang untuk diusir. Pemain dengan suara terbanyak keluar; kalau seri, tidak ada yang keluar.",
    "How it ends":"Akhir permainan",
    "The village wins when every werewolf is dead. The werewolves win when they equal or outnumber everyone else.":"Desa menang kalau semua werewolf tewas. Werewolf menang kalau jumlah mereka sama dengan atau melebihi pemain lainnya.",
    "How to play":"Cara bermain","The rules on one page":"Aturan dalam satu halaman",
    "A few players are secretly werewolves. The village has to find them before the pack takes over.":"Beberapa pemain diam-diam adalah werewolf. Desa harus menemukan mereka sebelum kawanan itu berkuasa.",
    "The four cards":"Empat kartu","Back":"Kembali","Main menu":"Menu utama",
    // status bar
    "Cards dealt":"Kartu dibagikan","Last words":"Kata terakhir","Game over":"Permainan selesai","Paused":"Dijeda","EN":"EN","ID":"ID","English":"English","Bahasa Indonesia":"Bahasa Indonesia",
    "Switch language to Indonesian":"Ganti bahasa ke Inggris","Mute sound":"Matikan suara","Turn sound on":"Nyalakan suara","Sound: on":"Suara: nyala","Background sound: on":"Suara latar: nyala","Background sound: off":"Suara latar: mati","Sound: off":"Suara: mati","Game menu":"Menu permainan",
    // news
    "The werewolves attacked, but the doctor saved their victim.":"Werewolf menyerang, tetapi dokter menyelamatkan korbannya.",
    "Nobody died.":"Tidak ada yang tewas.","A quiet night.":"Malam yang tenang.",
    "The village could not agree.":"Desa tidak sepakat.","Nobody was voted out.":"Tidak ada yang diusir.",
    // messages
    "Too many tries. Wait a minute, then try again.":"Terlalu banyak percobaan. Tunggu sebentar, lalu coba lagi.",
    "That name is already taken at this table.":"Nama itu sudah dipakai di meja ini.",
    "Type a name of 1 to 20 letters or digits.":"Ketik nama 1 sampai 20 huruf atau angka.",
    "This room is full.":"Ruangan ini penuh.","You need at least 4 players.":"Butuh paling sedikit 4 pemain.",
    "Choose the werewolves' victim first.":"Pilih dulu korban werewolf.",
    "The game server cannot be reached. Check your connection.":"Server permainan tidak bisa dihubungi. Periksa koneksimu.",
    "The server did not allow that.":"Server tidak mengizinkannya.",
    "No room has that code.":"Tidak ada ruangan dengan kode itu.",
    "The game server is not set up yet. Fill in config.js, as the setup guide describes. The one-phone game works without it.":"Server permainan belum disiapkan. Isi config.js sesuai panduan. Permainan satu ponsel tetap bisa dimainkan.",
    "The game server refused a new session. Try again in a few minutes.":"Server permainan menolak sesi baru. Coba lagi beberapa menit lagi.",
    "The game server cannot be reached right now. The one-phone game still works.":"Server permainan sedang tidak bisa dihubungi. Permainan satu ponsel tetap bisa dimainkan.",
    "That seat code is not right.":"Kode kursi itu salah.","Check it on your old device.":"Periksa lagi di perangkat lamamu.",
    "This device already has a seat in this game.":"Perangkat ini sudah punya kursi di permainan ini.",
    "That seat cannot be asked for right now.":"Kursi itu belum bisa diminta sekarang.",
    // title and finding a table
    "Werewolf Table":"Werewolf Table",
    "Somebody at this table is a werewolf. Find them before the village runs out of villagers.":"Ada werewolf di meja ini. Temukan sebelum warga desa habis.",
    "Return to the table":"Kembali ke meja","Play":"Main","Play is unavailable":"Belum bisa main","Connecting…":"Menghubungkan…",
    "One-phone game":"Permainan satu ponsel",
    "For 4 or more players, each on their own phone or laptop.":"Untuk 4 pemain atau lebih, masing-masing dengan ponsel atau laptop sendiri.",
    "Find a table":"Cari meja","Start a new room":"Buat ruangan baru",
    "You get a code and a link to send to your friends.":"Kamu dapat kode dan tautan untuk dikirim ke teman-temanmu.",
    "Create a room":"Buat ruangan","Join a room":"Masuk ke ruangan","Room code":"Kode ruangan","For example K7M2QX":"Contoh: K7M2QX","Open":"Buka",
    "Send the link, share the code, or let a friend scan the square.":"Kirim tautannya, bagikan kodenya, atau minta teman memindai kotak ini.",
    "Link copied":"Tautan disalin","Copy invite link":"Salin tautan undangan","QR code for the invite link":"Kode QR untuk tautan undangan",
    // away notes
    "You can hand the game to the app.":"Kamu bisa menyerahkan permainan ke aplikasi.",
    "After 100 seconds any player can hand the game to the app.":"Setelah 100 detik, pemain mana pun bisa menyerahkan permainan ke aplikasi.",
    "Let the app take over":"Biarkan aplikasi mengambil alih",
    "You can take the controls.":"Kamu bisa mengambil kendali.",
    "After 100 seconds any player can take the controls.":"Setelah 100 detik, pemain mana pun bisa mengambil kendali.",
    "Take the room controls":"Ambil kendali ruangan",
    // names and lists
    "Your name":"Namamu","Save name":"Simpan nama","Join":"Gabung","away":"tidak aktif","new device":"perangkat baru","Someone":"Seseorang",
    // options
    "Theme for the whole room":"Tema untuk seluruh ruangan","Voting":"Voting","Secret":"Rahasia",
    "Discussion timer":"Waktu diskusi","No timer":"Tanpa waktu","3 min":"3 menit","5 min":"5 menit",
    "Last words before a voted-out player's card is shown":"Kata terakhir sebelum kartu pemain yang diusir diperlihatkan",
    "On":"Aktif","Off":"Mati","Theme":"Tema","Game options":"Pengaturan permainan",
    "Werewolves must be fewer than half the table, and the deck cannot be larger than the table.":"Werewolf harus kurang dari separuh meja, dan jumlah kartu tidak boleh melebihi jumlah pemain.",
    "Deal the cards":"Bagikan kartu",
    // one-phone setup and deal
    "Who is at the table?":"Siapa saja di meja?","Player name":"Nama pemain","Add":"Tambah","Remove":"Hapus",
    "Add every player except the moderator.":"Tambahkan semua pemain kecuali moderator.",
    "Play on your own phones instead":"Main dengan ponsel masing-masing saja",
    "Make sure nobody else can see the screen.":"Pastikan tidak ada orang lain yang melihat layar.",
    "Memorise it":"Hafalkan","Your pack:":"Kawananmu:",
    "Hide my card and pass it on":"Sembunyikan kartuku dan oper ponselnya","Hide my card and hand it to the moderator":"Sembunyikan kartuku dan serahkan ke moderator",
    // lobby
    "The village gathers":"Warga desa berkumpul","Lobby":"Lobi","Loading the table…":"Memuat meja…",
    "Check it with whoever invited you.":"Tanyakan lagi ke orang yang mengundangmu.","Try another code":"Coba kode lain",
    "You are moderating.":"Kamu menjadi moderator.","You see every card and run the nights.":"Kamu melihat semua kartu dan memandu setiap malam.","You do not get a card.":"Kamu tidak mendapat kartu.",
    "Switch to playing":"Pindah jadi pemain","Moderate this game?":"Jadi moderator permainan ini?",
    "You will see every card and will not play.":"Kamu akan melihat semua kartu dan tidak ikut bermain.",
    "Yes, moderate":"Ya, jadi moderator","Keep playing":"Tetap bermain",
    "Change name":"Ganti nama","Switch to moderating":"Pindah jadi moderator","Leave the table":"Tinggalkan meja",
    "Type your name":"Ketik namamu","Join as a player":"Gabung sebagai pemain","Moderate the game":"Jadi moderator",
    "A moderator sees every card and runs the nights.":"Moderator melihat semua kartu dan memandu setiap malam.",
    "With no moderator, the app does it.":"Kalau tidak ada moderator, aplikasi yang memandu.",
    "You":"Kamu","You are the moderator, and set the options and deal.":"Kamu moderatornya, jadi kamu yang mengatur permainan dan membagikan kartu.",
    "No moderator, so the app runs the nights.":"Tidak ada moderator, jadi aplikasi yang memandu malam.",
    "You set the options and deal, as the first player in.":"Kamu yang mengatur permainan dan membagikan kartu, karena kamu pemain pertama yang masuk.",
    "The table":"Meja","Nobody has joined yet.":"Belum ada yang bergabung.","In the deck":"Isi tumpukan kartu",
    "Leave this room and open another":"Keluar dari ruangan ini dan buka yang lain",
    // moderator board
    "The cards are out":"Kartu sudah dibagikan","Moderator":"Moderator","Begin night one":"Mulai malam pertama","Every card":"Semua kartu",
    "“Night falls. Everyone, close your eyes.”":"“Malam tiba. Semuanya, pejamkan mata.”",
    "Picks fill in below; tap a name to override.":"Pilihan muncul di bawah; ketuk nama untuk menggantinya.",
    "(the pack is split, you decide)":"(kawanan tidak sepakat, kamu yang menentukan)",
    "“Werewolves, wake up and choose your victim.”":"“Werewolf, bangun dan pilih korbanmu.”",
    "“Doctor, wake up. Who will you protect?”":"“Dokter, bangun. Siapa yang mau kamu lindungi?”",
    "The doctor is dead. Say the line anyway, pause, and move on.":"Dokter sudah tewas. Tetap ucapkan kalimatnya, beri jeda, lalu lanjutkan.",
    "“Seer, wake up. Who do you want to check?”":"“Peramal, bangun. Siapa yang mau kamu periksa?”",
    "The seer is dead. Say the line anyway, pause, and move on.":"Peramal sudah tewas. Tetap ucapkan kalimatnya, beri jeda, lalu lanjutkan.",
    "End the night":"Akhiri malam","Choose the werewolves' victim to continue.":"Pilih korban werewolf untuk melanjutkan.",
    "Discussion":"Diskusi","Pause":"Jeda","Start":"Mulai","Reset":"Ulang","Show their card":"Perlihatkan kartunya",
    "“Everyone, wake up.”":"“Semuanya, bangun.”","Open the vote":"Buka voting","Who is voted out?":"Siapa yang diusir?",
    "Secret vote: only you can see the tally.":"Voting rahasia: hanya kamu yang bisa melihat hitungannya.",
    "The leader is preselected; tap to change it.":"Suara terbanyak sudah dipilihkan; ketuk untuk menggantinya.",
    "Count raised hands, then tap the player.":"Hitung tangan yang terangkat, lalu ketuk pemainnya.",
    "Pick a player":"Pilih pemain","Nobody is voted out":"Tidak ada yang diusir",
    // captain's tools
    "Captain's tools":"Alat kapten","Resume the game":"Lanjutkan permainan","Pause the game":"Jeda permainan","Undo the last step":"Batalkan langkah terakhir",
    "Remove which player?":"Pemain mana yang dikeluarkan?","Their card is shown to everyone and they are out of the game.":"Kartunya diperlihatkan ke semua orang dan dia keluar dari permainan.",
    "Cancel":"Batal","End this game for everyone?":"Akhiri permainan ini untuk semua orang?","End game":"Akhiri permainan",
    "Remove a player":"Keluarkan pemain","End this game":"Akhiri permainan ini",
    // ending
    "Friendly fire: the pack killed one of its own.":"Senjata makan tuan: kawanan membunuh anggotanya sendiri.",
    "The wolves chose nobody.":"Werewolf tidak memilih siapa pun.",
    "Play again, same setup":"Main lagi, pengaturan sama","Change options":"Ubah pengaturan","Give up the moderator seat":"Lepas kursi moderator","What next":"Selanjutnya",
    "Waiting for the next game to be set up.":"Menunggu permainan berikutnya disiapkan.","You keep your seat.":"Kursimu tetap aman.",
    "The werewolves win":"Werewolf menang","The village wins":"Desa menang",
    "The pack now matches the villagers in number.":"Jumlah kawanan sekarang menyamai jumlah warga.","Every werewolf is dead.":"Semua werewolf sudah tewas.",
    "Who was who":"Siapa jadi apa","Honours":"Penghargaan","How it happened":"Jalannya permainan",
    // player screens
    "Hold to see your card":"Tahan untuk melihat kartumu","Shield your screen first.":"Tutupi layarmu dulu.",
    "Your check:":"Hasil periksamu:","you picked yourself, so you learn nothing.":"kamu memilih dirimu sendiri, jadi tidak dapat informasi apa-apa.",
    "Your pick:":"Pilihanmu:","Your hunch:":"Firasatmu:","Last night":"Tadi malam",
    "The night ends by itself when everyone has.":"Malam berakhir sendiri kalau semua sudah memilih.","End the night now":"Akhiri malam sekarang","Room controls":"Kendali ruangan",
    "What the dead can see":"Yang bisa dilihat pemain tewas","You see everything now, like the moderator.":"Sekarang kamu melihat semuanya, seperti moderator.","Keep it to yourself.":"Simpan untuk dirimu sendiri.",
    "still picking":"masih memilih",
    "A game is under way":"Permainan sedang berlangsung","Watching":"Menonton",
    "Add your name to get a card at the next deal.":"Isi namamu supaya dapat kartu di pembagian berikutnya.",
    "The village":"Desa","Your card":"Kartumu",
    "The game is paused.":"Permainan dijeda.","Picks and votes are on hold.":"Pilihan dan voting ditahan dulu.",
    "You are dead.":"Kamu sudah tewas.","Stay quiet.":"Jangan bersuara.","You can watch the whole game from here.":"Kamu bisa menonton seluruh permainan dari sini.",
    "Hold the card to see who you are.":"Tahan kartu untuk melihat peranmu.","The first night begins when everyone is ready.":"Malam pertama dimulai kalau semua sudah siap.",
    "Wait for morning.":"Tunggu sampai pagi.","Hold your card to see what your pick did.":"Tahan kartumu untuk melihat hasil pilihanmu.",
    "Pick one player":"Pilih satu pemain",
    "Everyone picks at night, so nobody can tell who has a power.":"Semua orang memilih saat malam, supaya tidak ketahuan siapa yang punya kekuatan.",
    "Hold your card to see what your pick does.":"Tahan kartumu untuk melihat apa arti pilihanmu.",
    "You have been voted out.":"Kamu diusir lewat voting.","Say your last words.":"Sampaikan kata terakhirmu.","Any last words?":"Ada kata terakhir?",
    "Vote someone out":"Pilih siapa yang diusir","The vote":"Voting","Secret vote.":"Voting rahasia.",
    "You can change your vote until it closes.":"Kamu bisa mengganti pilihan sampai voting ditutup.",
    "Talk it over.":"Silakan berdiskusi.","The vote opens when the table is ready.":"Voting dibuka kalau meja sudah siap.",
    // announcements
    "The cards are dealt":"Kartu dibagikan","Night falls":"Malam tiba","The village wakes":"Desa terbangun",
    "You were killed in the night":"Kamu tewas tadi malam","You were voted out":"Kamu diusir lewat voting","You were removed from the game":"Kamu dikeluarkan dari permainan",
    // seats
    "Move to another device":"Pindah ke perangkat lain",
    "Scan this square with the other device.":"Pindai kotak ini dengan perangkat yang lain.",
    "Or open the room there, choose “I had a seat here”, and type this seat code.":"Atau buka ruangannya di sana, pilih “Saya punya kursi di sini”, lalu ketik kode kursi ini.",
    "This device then gives up the seat.":"Setelah itu perangkat ini melepas kursinya.",
    "Seat code":"Kode kursi","Whoever has this code can take your seat and see your card.":"Siapa pun yang punya kode ini bisa mengambil kursimu dan melihat kartumu.",
    "Close":"Tutup","I had a seat here":"Saya punya kursi di sini","Get your seat back":"Ambil kembali kursimu",
    "Seat code from your old device":"Kode kursi dari perangkat lamamu","8 letters and digits":"8 huruf dan angka","Take my seat":"Ambil kursiku",
    "Tell the table it is you, then wait for someone there to agree.":"Beri tahu meja bahwa itu kamu, lalu tunggu ada yang menyetujui.",
    "No code?":"Tidak punya kode?","Tap your name and the table can hand the seat over.":"Ketuk namamu dan meja bisa menyerahkan kursinya.",
    "Only seats whose device has gone quiet are listed.":"Hanya kursi yang perangkatnya sudah tidak aktif yang ditampilkan.",
    "Close the game on your old device and wait half a minute.":"Tutup permainan di perangkat lamamu dan tunggu setengah menit.",
    "Your name then shows up here.":"Setelah itu namamu muncul di sini.",
    "Hand over the seat":"Serahkan kursinya","Refuse":"Tolak","QR code that moves your seat":"Kode QR untuk memindahkan kursimu"
  };
  const P=[
    [/^Night (\d+)\.?$/,m=>"Malam "+m[1]+(m[0].endsWith(".")?".":"")],
    [/^Day (\d+)\.?$/,m=>"Hari "+m[1]+(m[0].endsWith(".")?".":"")],
    [/^Round (\d+)\.$/,"Ronde $1."],
    [/^Vote, day (\d+)$/,"Voting, hari $1"],
    [/^(\d+) of (\d+) alive$/,"$1 dari $2 masih hidup"],
    [/^Votes: (.+)\.$/,"Suara: $1."],
    [new RegExp("^They were a ("+RN+")\\.$"),m=>"Kartunya: "+ROLE[m[1]]+"."],
    [new RegExp("^The village voted out (.+), a ("+RN+")\\.$"),m=>"Desa mengusir "+m[1]+", seorang "+ROLE[m[2]]+"."],
    [/^The village voted out (.+)\.$/,"Desa mengusir $1."],
    [/^(.+) was removed from the game\.$/,"$1 dikeluarkan dari permainan."],
    [/^(.+) was killed in the night\.$/,"$1 tewas tadi malam."],
    [/^Waiting for (.+)\.$/,"Menunggu $1."],
    [new RegExp("^(\\d+) ("+RN+")$"),m=>m[1]+" "+ROLE[m[2]]],
    [new RegExp("^("+RN+"), died$"),m=>ROLE[m[1]]+", tewas"],
    [/^The moderator has not been seen for (over 100|\d+) seconds(, so the game is paused)?\.$/,m=>"Moderator sudah "+SEC(m[1])+" detik tidak terlihat"+(m[2]?", jadi permainan dijeda":"")+"."],
    [/^(.+) holds the room controls and has not been seen for (over 100|\d+) seconds\.$/,m=>m[1]+" memegang kendali ruangan dan sudah "+SEC(m[2])+" detik tidak terlihat."],
    [/^(\d+(?:\.\d+)?) minutes$/,"$1 menit"],
    [/^The deck for (\d+) players?$/,"Kartu untuk $1 pemain"],
    [/^Fewer (.+)$/,m=>"Kurangi "+(ROLE[m[1]]||m[1])],
    [/^More (.+)$/,m=>"Tambah "+(ROLE[m[1]]||m[1])],
    [/^(\d+) more players? needed to start\.$/,"Butuh $1 pemain lagi untuk mulai."],
    [/^Pass the phone to (.+)$/,"Oper ponsel ke $1"],
    [/^Card (\d+) of (\d+)$/,"Kartu $1 dari $2"],
    [/^I am (.+)\. Show my card$/,"Saya $1. Perlihatkan kartuku",true],
    [/^(.+), this is you$/,"$1, ini kartumu"],
    [/^No room has the code (\S+)\.$/,"Tidak ada ruangan dengan kode $1."],
    [/^You are playing as (.+)\.$/,"Kamu bermain sebagai $1."],
    [/^Your record on this device: (\d+) games?, (\d+) won\.$/,"Catatanmu di perangkat ini: $1 permainan, $2 menang."],
    [/^(.+) is already moderating\.$/,"$1 sudah menjadi moderator."],
    [/^(.+) is the moderator, and sets the options and deals\.$/,"$1 moderatornya, jadi dia yang mengatur permainan dan membagikan kartu."],
    [/^(.+) sets the options and deals, as the first player in\.$/,"$1 yang mengatur permainan dan membagikan kartu, karena dia pemain pertama yang masuk."],
    [/^Players \((\d+)\)$/,"Pemain ($1)"],
    [/^(\d+) of (\d+) players have looked at their card\.$/,"$1 dari $2 pemain sudah melihat kartunya."],
    [/^(\d+) of (\d+) players have locked in a pick on their phone\.$/,"$1 dari $2 pemain sudah mengunci pilihan di ponselnya."],
    [/^(\d+) of (\d+) players have picked\.$/,"$1 dari $2 pemain sudah memilih."],
    [/^(\d+) of (\d+) have voted\.$/,"$1 dari $2 sudah memilih."],
    [/^Close the vote \((\d+) of (\d+) voted\)$/,"Tutup voting ($1 dari $2 sudah memilih)"],
    [/^(.+) has not picked yet\.$/,"$1 belum memilih."],
    [/^(.+) was protected last night and cannot be chosen again\.$/,"$1 sudah dilindungi tadi malam dan tidak bisa dipilih lagi."],
    [/^(.+) was protected last night, so it does not count\.$/,"$1 sudah dilindungi tadi malam, jadi tidak dihitung."],
    [/^(.+) is protected tonight\.$/,"$1 dilindungi malam ini."],
    [/^(.+) is a werewolf\. Nod\.$/,"$1 adalah werewolf. Mengangguklah.",true],
    [/^(.+) is not a werewolf\. Shake your head\.$/,"$1 bukan werewolf. Gelengkan kepala.",true],
    [/^(.+) has been voted out and gets 20 seconds to speak before their card is shown\.$/,"$1 diusir dan punya 20 detik untuk bicara sebelum kartunya diperlihatkan."],
    [/^(.+) has been voted out\.$/,"$1 diusir lewat voting."],
    [/^Vote out (.+)$/,"Usir $1"],
    [/^Sharpest eye: (.+) found (\d+) werewol(?:f|ves)\.$/,"Mata paling jeli: $1 menemukan $2 werewolf."],
    [/^Steady hands: (.+) saved (\d+) li(?:fe|ves)\.$/,"Tangan dingin: $1 menyelamatkan $2 nyawa."],
    [/^Most suspected: (.+), with (\d+) votes across the game\.$/,"Paling dicurigai: $1, dengan $2 suara sepanjang permainan."],
    [/^Still standing: (.+)\.$/,"Masih bertahan: $1."],
    [/^[Tt]he wolves went for (.+)\.$/,m=>(m[0][0]==="T"?"W":"w")+"erewolf mengincar "+m[1]+"."],
    [/^The doctor protected (.+)\.$/,"Dokter melindungi $1."],
    [/^The seer checked (.+): (a werewolf|not a werewolf)\.$/,m=>"Peramal memeriksa "+m[1]+": "+(m[2]==="a werewolf"?"werewolf":"bukan werewolf")+"."],
    [/^(.+) died\.$/,"$1 tewas."],
    [new RegExp("^(.+) is the ("+RN+")\\.$"),m=>m[1]+" adalah "+ROLE[m[2]]+"."],
    [/^(.+) is a werewolf\.$/,"$1 adalah werewolf."],
    [/^(.+) is not a werewolf\.$/,"$1 bukan werewolf."],
    [/^(.+) \(yourself\)$/,"$1 (dirimu sendiri)"],
    [/^(.+) \(a packmate\)$/,"$1 (teman sekawanan)"],
    [/^picked (.+)$/,"memilih $1"],
    [/^(.+) picked (.+)\.$/,"$1 memilih $2."],
    [/^You are in for the next game, (.+)\.$/,"Kamu ikut di permainan berikutnya, $1."],
    [/^Locked in: (.+)$/,"Terkunci: $1"],
    [/^You asked for the seat of (.+)\.$/,"Kamu meminta kursi $1."],
    [/^(\d+) devices are asking for the seat of (.+)\.$/,"$1 perangkat meminta kursi $2."],
    [/^Refuse, then have (.+) ask again\.$/,"Tolak dulu, lalu minta $1 mengajukan lagi."],
    [/^A new device is asking for the seat of (.+), whose own device has gone quiet\.$/,"Ada perangkat baru yang meminta kursi $1, sementara perangkat $1 sendiri sudah tidak aktif."],
    [/^Agree only if (.+) is the one asking\.$/,"Setujui hanya kalau memang $1 yang meminta."]
  ];
  // small pieces that sit inside a list of names
  const SUBS=[[/ \(you\)/g," (kamu)"],[/ \(dead\)/g," (tewas)"],[/, who picked /g,", yang memilih "]];
  const dec=t=>t.replace(/&#39;/g,"'").replace(/&quot;/g,'"').replace(/&lt;/g,"<").replace(/&gt;/g,">").replace(/&amp;/g,"&");
  const enc=t=>t.replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  // multi: only patterns written to span two sentences may match a text that has several
  function one(t,multi){
    if(Object.prototype.hasOwnProperty.call(X,t))return X[t];
    for(const [re,f,span] of P){
      if(multi&&!span)continue;
      const m=re.exec(t);if(m)return typeof f==="function"?f(m):f.replace(/\$(\d)/g,(_,i)=>m[+i]);
    }
    return null;
  }
  function phrase(t){
    const parts=t.split(/(?<=[.?!])\s+/);
    if(parts.length<2){const r=one(t);if(r!=null)return r}
    else{
      if(Object.prototype.hasOwnProperty.call(X,t))return X[t];
      const each=parts.map(p=>one(p));
      if(each.every(x=>x!=null))return each.join(" ");
      const whole=one(t,true); if(whole!=null)return whole;
      if(each.some(x=>x!=null)){
        if(I18N.debug)parts.forEach((p,i)=>{if(each[i]==null)I18N.miss.add(p)});
        return parts.map((p,i)=>each[i]==null?p:each[i]).join(" ");
      }
    }
    let s=t; for(const [re,v] of SUBS)s=s.replace(re,v);
    if(s!==t)return s;
    if(I18N.debug)I18N.miss.add(t);
    return null;
  }
  function text(raw){
    const m=/^(\s*)([\s\S]*?)(\s*)$/.exec(raw),core=m[2];
    if(!core||!/[A-Za-z]/.test(core))return raw;
    const r=phrase(dec(core));
    if(r!=null&&I18N.debug)I18N.out.add(r);
    return r==null?raw:m[1]+enc(r)+m[3];
  }
  I18N.html=function(h){
    if(I18N.lang!=="id"||!h)return h;
    return h.replace(/(<svg[\s\S]*?<\/svg>)|(<[^>]*>)|([^<]+)/g,(all,svg,tag,txt)=>{
      if(svg)return svg;
      if(tag)return tag.replace(/\b(placeholder|aria-label)="([^"]*)"/g,(a,k,v)=>k+'="'+text(v)+'"');
      return text(txt);
    });
  };
  I18N.set=function(l){
    I18N.lang=l==="id"?"id":"en";
    try{localStorage.setItem("ww-lang",I18N.lang)}catch(e){}
    try{document.documentElement.lang=I18N.lang}catch(e){}
  };
  let l=null;
  try{l=localStorage.getItem("ww-lang")}catch(e){}
  if(!l){try{l=/^id\b/i.test(navigator.language||"")?"id":"en"}catch(e){l="en"}}
  I18N.lang=l==="id"?"id":"en";
  try{document.documentElement.lang=I18N.lang}catch(e){}
})();
