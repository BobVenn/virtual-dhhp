import { KaraokeTrackInfo } from '../types/campus';

type CompactTrackTuple = [
  trackId: string,
  title: string,
  artist: string,
  durationMs: number,
  previewUrl: string | null,
  youtubeIds?: string[],
];

interface CompactPlaylistEntry {
  title: string;
  coverUrl?: string;
  rows: CompactTrackTuple[];
}

const COMPACT_PLAYLISTS: Record<string, CompactPlaylistEntry> = {
  "37i9dQZEVXbLdGSmz6xilI": {
    "title": "Top 50 - Vietnam",
    "coverUrl": "https://charts-images.scdn.co/assets/locale_en/regional/daily/region_vn_default.jpg",
    "rows": [
      [
        "3vazRRgWcQXqWVmD0PJejS",
        "Như Một Người Rưng",
        "Osad, Hà An Huy",
        177313,
        "https://p.scdn.co/mp3-preview/62b733581bf63326bafc070115df7c1e67474a2a",
        [
          "rj6QZTPPRL4",
          "Azxg4VMJzPs",
          "VRzjUqHtuxE",
          "hGu7BVQy5G0",
          "5PCsdeSLUC8",
          "WYLBbFqmE5Q"
        ]
      ],
      [
        "6CTdPSNvUYw7UjerVIkUia",
        "xương rồng (intro)",
        "Dangrangto, DONAL",
        245040,
        "https://p.scdn.co/mp3-preview/86f28bd9e4d2c7904c92ccb5d756195a459f54a7",
        [
          "PWRlaRB2F_g",
          "WET10yicOZo",
          "mL7gywVSWSY",
          "LH57l504oTM",
          "hElUHb57iy4",
          "m8r2ACp2ebA"
        ]
      ],
      [
        "6flJE5kzGGFK30F7kBPPno",
        "chờ chút... (feat. CONGB)",
        "TINH HÀ \"SAY HI\", CONGB",
        223476,
        "https://p.scdn.co/mp3-preview/f08beea19d90412c6ecc6e3631764e69b673647e",
        [
          "X_x5JG0JcF4",
          "I6kuuYy6L8g",
          "pJ9nx8oL5jk",
          "GczyPW3vbrc",
          "X4ck5x97lsc",
          "DjsuYo6Pgzk"
        ]
      ],
      [
        "2HEd2fkMbbIclpv8pYvWW0",
        "để dành cho em",
        "Dangrangto, DONAL",
        293549,
        "https://p.scdn.co/mp3-preview/b47569d6a6d848ecb9397457197b3cbd3a387a85"
      ],
      [
        "6ELX356o21U28T73ZxruUj",
        "Tìm Em (feat. Bảo Anh)",
        "Hngle, Bảo Anh",
        274589,
        "https://p.scdn.co/mp3-preview/cefd18946df8116fc5ea3aed8e7de02d02357b03"
      ],
      [
        "2HRgqmZQC0MC7GeNuDIXHN",
        "Seven (feat. Latto) (Explicit Ver.)",
        "Jung Kook, Latto",
        183550,
        "https://p.scdn.co/mp3-preview/c6f315711a77fba52139f54587afa7e7d16a1232"
      ],
      [
        "1ApIGNgp1azc0qB61x4GzG",
        "Không Buông",
        "Hngle, Ari",
        174866,
        "https://p.scdn.co/mp3-preview/b9e75f034130a8e380586cd06a3e407528550f39"
      ],
      [
        "3zLYevIPZQMpSPF5TOaWtt",
        "THẾ NÀO LÀ ĐÚNG? (\"CHỊ CHỊ EM EM 3\" ORIGINAL SOUNDTRACK)",
        "Bảo Anh",
        233739,
        "https://p.scdn.co/mp3-preview/6206660766f2f1e530ba0a5483e96d321a4c4db9"
      ],
      [
        "6mKMGpkgP2cH5gmqILWe7b",
        "vết thương",
        "Fishy",
        261617,
        "https://p.scdn.co/mp3-preview/09f4c6918217ec1631722cedb2cd5af0d2335d31"
      ],
      [
        "4nXrVH5xwN1w6TpmP7uu8n",
        "Exit Sign",
        "HIEUTHUHAI, marzuz",
        201589,
        "https://p.scdn.co/mp3-preview/47f94d8eb847fbbebfb6abc10f1e136c1b8474d1"
      ],
      [
        "7bFFUPBiF15n8m8RziqS4o",
        "dự báo thời tiết hôm nay mưa",
        "GREY D",
        281493,
        "https://p.scdn.co/mp3-preview/eb863cab39f62cb2321e8043ff80a4b3595e053c"
      ],
      [
        "5KlOG7dWMeX9behheWgtrl",
        "Quá Đủ Rồi",
        "CoolKid",
        242142,
        "https://p.scdn.co/mp3-preview/45c7ffe745bd078eeb738c83850e7f38ffc7c752"
      ],
      [
        "4TyQKEifYDWTfTSRwpxlYI",
        "Bông Hoa Đẹp Nhất",
        "Quân A.P",
        315311,
        "https://p.scdn.co/mp3-preview/43eb59272ceb16484a14f36633b678a8f3abe0a8"
      ],
      [
        "16LxkZoBIPTdI1sbQTzlg4",
        "3 Phải 6 Đừng",
        "Quân A.P",
        240898,
        "https://p.scdn.co/mp3-preview/58a471f5f1cb75bfd02a377b2d9358ec2d527dd1"
      ],
      [
        "7uUuftbcr94tzGOCJSM25u",
        "In Love",
        "Low G, JustaTee",
        200923,
        "https://p.scdn.co/mp3-preview/b6d6878a0668ca0980479ba4a27c7985d4689662"
      ],
      [
        "4s5qAgRqUlN57EE4sgo5H3",
        "Wrong Times (Remake)",
        "YoungPuppy, Dangrangto",
        214629,
        "https://p.scdn.co/mp3-preview/0e5cf0398cf411d3eeed17f78f4207268c6b21b2"
      ],
      [
        "5xVCfx47vCXuLdpfbepqEo",
        "Người Im Lặng Gặp Người Hay Nói",
        "HIEUTHUHAI",
        256000,
        "https://p.scdn.co/mp3-preview/9ce401257b2c8dbed987f62133c0dd723de9c01a"
      ],
      [
        "1IWEzoYndBj6ntPQ1nYiFP",
        "LAVIEM (feat. Quang Hùng MasterD, CAPTAIN BOY, Pháp Kiều, CoolKid & Danny Chung)",
        "TINH HÀ \"SAY HI\", Quang Hùng MasterD, CAPTAIN BOY, Pháp Kiều, CoolKid, Danny Chung",
        270620,
        "https://p.scdn.co/mp3-preview/a8e5b659929fc6d8b6762e6c6c6217e6128dc9bc"
      ],
      [
        "6Qwl74olNi1rl65FNxG5We",
        "Và Thế Giới Đã Mất Đi Một Người Cô Đơn",
        "marzuz, Changg",
        201176,
        "https://p.scdn.co/mp3-preview/f5bec4ef9b595a32658446c4ec69f09b9a00d81a"
      ],
      [
        "4BdB08vuS9r4HOoY7GkAxT",
        "Nếu Ngày Ấy",
        "SOOBIN",
        292757,
        "https://p.scdn.co/mp3-preview/a31070b307373985a19893eba14e2b29c761fef9"
      ],
      [
        "1QaKrTGAqDYzohALdW5IxO",
        "Chuyện Tình Tứ Cứ Từ Từ Tính",
        "Trúc Nhân, MIN",
        214622,
        "https://p.scdn.co/mp3-preview/da8b4a9cb23bda4eab08bb19730524c20d27d684"
      ],
      [
        "6TGwaBlfUGVoeZMBLzvXGP",
        "thế giới của anh",
        "Dangrangto, DONAL",
        263986,
        "https://p.scdn.co/mp3-preview/91499b62c1d7e777e566b042bee03981dff49d04"
      ],
      [
        "6aPYnXjkZynhGXidGqIg9d",
        "Âm Thầm Bên Em",
        "Sơn Tùng M-TP",
        293112,
        "https://p.scdn.co/mp3-preview/2ba7298eac1d04811db9b2ce56cc38e71da70281"
      ],
      [
        "1ULhtqJ4p9g0Giyu8bxCb4",
        "Anh Vẫn Ở Đây",
        "Quang Đăng Trần, ViAM",
        278333,
        "https://p.scdn.co/mp3-preview/87a7f77fdb3645c42339cecd869b8408b44f320b"
      ],
      [
        "6Zoi4ue74UdUeYmHXItXnf",
        "Vùng An Toàn",
        "B Ray, V#",
        265954,
        "https://p.scdn.co/mp3-preview/7a7d2b1b7c2f79375482d33895b9877134648aa7"
      ],
      [
        "3T7XHOdRcyhKU3QCB6kZG3",
        "chẳng phải tình đầu sao đau đến thế",
        "MIN, Dangrangto, antransax",
        283333,
        "https://p.scdn.co/mp3-preview/d9c61aaec16bd618ab5e3a37ceb195241abbff12"
      ],
      [
        "1RNkETQqy5xosPUg4i5aiY",
        "Wrong Times",
        "YoungPuppy, Dangrangto",
        211200,
        "https://p.scdn.co/mp3-preview/f714eeb8e0c000d60797f436267ad50650d16951"
      ],
      [
        "73RcFjiDtStfP3GCW44vJu",
        "Ngày Rời Chuyến Bay",
        "Minh Huy, Pinny",
        229385,
        "https://p.scdn.co/mp3-preview/4bdda5bf525fb90942114644ab19604813ba23aa"
      ],
      [
        "3J3nv18iIrOhca1ZWNeuyW",
        "Đã Lỡ Yêu Em Nhiều",
        "JustaTee",
        261105,
        "https://p.scdn.co/mp3-preview/3e2b81c1239cc825fac6c47a68ee7aeee5d73a6b"
      ],
      [
        "0pSTK0qekDyWdGvbDuuCfC",
        "Tình Mình Lạ Kì",
        "Lil Zpoet",
        300750,
        "https://p.scdn.co/mp3-preview/61a8b4b66c565dd21401f179296efb2c9b11e263"
      ],
      [
        "5BTzf3doGTigDIYUFtbkI9",
        "Sinh Ra Đã Là Thứ Đối Lập Nhau (feat. Badbies)",
        "Emcee L (Da LAB), Da LAB, Badbies",
        234168,
        "https://p.scdn.co/mp3-preview/ef23ebead5ba14e99915a524f602703bfd2b3580"
      ],
      [
        "3DLtPObflLQBodZN8qGODT",
        "2AM",
        "JustaTee, BigDaddy",
        258281,
        "https://p.scdn.co/mp3-preview/6d0f7a2153450be0fba6e8a5bf7037dc98404c9a"
      ],
      [
        "41DlPJXKTCypXdf2eSqa03",
        "bình yên",
        "Vũ., Binz",
        195974,
        "https://p.scdn.co/mp3-preview/109f6cd9c0e5c8aa8840950a8e66352e8b859c76"
      ],
      [
        "2a5hng9yXtbjtTVVm9UviC",
        "Mơ",
        "Vũ Cát Tường",
        262191,
        "https://p.scdn.co/mp3-preview/7adcbd9251aca82c23778a01a512a34ca09d944d"
      ],
      [
        "4CUvVaAYuXtvYURLFz7EIL",
        "Chuyện Đôi Ta (feat. Muộii)",
        "Emcee L (Da LAB), Da LAB, Muộii (Starry Night)",
        208048,
        "https://p.scdn.co/mp3-preview/60f2890723d368b51c9a44ae49a444253c139b7f"
      ],
      [
        "0a32EBPjqAe47cYDPE5Ia5",
        "Em (feat. SOOBIN)",
        "Binz, SOOBIN",
        296983,
        "https://p.scdn.co/mp3-preview/694b8fc73abb790b2579925255d6d77149401a45"
      ],
      [
        "6VXVYATpQXEIoZ97NnWCmn",
        "Vì Anh Đâu Có Biết",
        "Madihu, Vũ.",
        241919,
        "https://p.scdn.co/mp3-preview/9a21a885ced987b78453ac26fb55ec9d76a43a75"
      ],
      [
        "7aBUKC55ymgBw7M5gdppte",
        "MRT (feat. Xuân Định K.Y, buitruonglinh, CAPTAIN BOY & HYO)",
        "TINH HÀ \"SAY HI\", Xuân Định K.Y, buitruonglinh, CAPTAIN BOY, HYO",
        331194,
        "https://p.scdn.co/mp3-preview/d6505647f524c4c55d77d954d49a458bcfe1fdc1"
      ],
      [
        "7Ap1JyVKsS8dWQgyKUCUwy",
        "Để Dành Khi Thức Giấc",
        "SIVAN",
        214153,
        "https://p.scdn.co/mp3-preview/57156b3319bde4b6e7b97e1ce7ed3ae376a00c05"
      ],
      [
        "0NyrI1tMvqcK3vU5z9DMdI",
        "She Neva Knows",
        "JustaTee",
        293000,
        "https://p.scdn.co/mp3-preview/48e0f42beabe6e2953c33ddce31c4a3367696101"
      ],
      [
        "4gaxEUZE4z9pJAVTSFwgQI",
        "một đời",
        "14 Casper, Bon Nghiêm, buitruonglinh",
        328240,
        "https://p.scdn.co/mp3-preview/9b80e788ce7b62bfbed9615ccb03e3dea5d48084"
      ],
      [
        "5cn5oHiXJTLiuthgbgfkMh",
        "Vết Mưa",
        "Vũ Cát Tường",
        210067,
        "https://p.scdn.co/mp3-preview/9cb7a2810310ed100f554a65cab0b75fad4d989c"
      ],
      [
        "68lbSrXDORS51pmyjZv712",
        "SWIM",
        "BTS",
        159007,
        "https://p.scdn.co/mp3-preview/acafb81cc609de53b9687a40f214f79d828b6947"
      ],
      [
        "0fGJiHH6xSUJU1MAVjxq5m",
        "Bạn Đời",
        "Karik, GDucky",
        306477,
        "https://p.scdn.co/mp3-preview/a870edf7219f0a15bb2671302af24526b2fdf6d5"
      ],
      [
        "27Z9T0mSWHYWSj9SNOGvyt",
        "Thằng Điên",
        "JustaTee, Phương Ly",
        234000,
        "https://p.scdn.co/mp3-preview/3afe0fb96801400693d36005eb356ede28707c53"
      ],
      [
        "6nInHlewtrNKguNKlXt0Ur",
        "Nắng có mang em về",
        "Shartnuss, Phankeo, Tr.D",
        254304,
        "https://p.scdn.co/mp3-preview/d6c1e55d02fd1f21e14a1b54cb5b1698d062ba9b"
      ],
      [
        "5tdz7T4hTxA1ipJMBe24uX",
        "ex's hate me, Pt.2",
        "AMEE",
        216500,
        "https://p.scdn.co/mp3-preview/3b9691b9beaa9d024922121e9a88da8aa18269bc"
      ],
      [
        "1K0HQ30Wc11okzlcnFA7Ub",
        "Không Thể Say",
        "HIEUTHUHAI",
        228413,
        "https://p.scdn.co/mp3-preview/3fbb5d06a65ae0d09fd3ccd972b59969f84673c0"
      ],
      [
        "4M0JP3vybYgPQSnIvPrRuW",
        "Ác Mộng Đẹp",
        "Đạt G",
        301714,
        "https://p.scdn.co/mp3-preview/20f94feed5ac4044052e672052b1e060b7f36751"
      ],
      [
        "4Qt47y3EVOHQjILfzJ8NhI",
        "Nơi Này Có Anh",
        "Sơn Tùng M-TP",
        260117,
        "https://p.scdn.co/mp3-preview/fa6101b304fc105369d3be098ddc15810f294ae7"
      ]
    ]
  },
  "37i9dQZF1DX0F4i7Q9pshJ": {
    "title": "Hot Hits Vietnam",
    "coverUrl": "https://image-cdn-ak.spotifycdn.com/image/ab67706f00000001a3ef77cf30f950a800ead331",
    "rows": [
      [
        "6Qwl74olNi1rl65FNxG5We",
        "Và Thế Giới Đã Mất Đi Một Người Cô Đơn",
        "marzuz, Changg",
        201176,
        "https://p.scdn.co/mp3-preview/f5bec4ef9b595a32658446c4ec69f09b9a00d81a"
      ],
      [
        "6GM4ZOBDcDroldUxI8GZ2B",
        "Ai Ngoài Anh",
        "VSTRA, Tyronee",
        199000,
        "https://p.scdn.co/mp3-preview/56ecc2acb792f523de707204f3c06b44580af3bc"
      ],
      [
        "0e6fZkLArSmDIHnZcIua7t",
        "Không Yêu Em Thì Yêu Ai?",
        "Vũ., Low G",
        232647,
        "https://p.scdn.co/mp3-preview/8d13ca194407b8d250db9a1a90fae6fee69eded6"
      ],
      [
        "6flJE5kzGGFK30F7kBPPno",
        "chờ chút... (feat. CONGB)",
        "TINH HÀ \"SAY HI\", CONGB",
        223476,
        "https://p.scdn.co/mp3-preview/f08beea19d90412c6ecc6e3631764e69b673647e",
        [
          "X_x5JG0JcF4",
          "I6kuuYy6L8g",
          "pJ9nx8oL5jk",
          "GczyPW3vbrc",
          "X4ck5x97lsc",
          "DjsuYo6Pgzk"
        ]
      ],
      [
        "3vazRRgWcQXqWVmD0PJejS",
        "Như Một Người Rưng",
        "Osad, Hà An Huy",
        177313,
        "https://p.scdn.co/mp3-preview/62b733581bf63326bafc070115df7c1e67474a2a",
        [
          "rj6QZTPPRL4",
          "Azxg4VMJzPs",
          "VRzjUqHtuxE",
          "hGu7BVQy5G0",
          "5PCsdeSLUC8",
          "WYLBbFqmE5Q"
        ]
      ],
      [
        "6Zoi4ue74UdUeYmHXItXnf",
        "Vùng An Toàn",
        "B Ray, V#",
        265954,
        "https://p.scdn.co/mp3-preview/7a7d2b1b7c2f79375482d33895b9877134648aa7"
      ],
      [
        "6CTdPSNvUYw7UjerVIkUia",
        "xương rồng (intro)",
        "Dangrangto, DONAL",
        245040,
        "https://p.scdn.co/mp3-preview/86f28bd9e4d2c7904c92ccb5d756195a459f54a7",
        [
          "PWRlaRB2F_g",
          "WET10yicOZo",
          "mL7gywVSWSY",
          "LH57l504oTM",
          "hElUHb57iy4",
          "m8r2ACp2ebA"
        ]
      ],
      [
        "73RcFjiDtStfP3GCW44vJu",
        "Ngày Rời Chuyến Bay",
        "Minh Huy, Pinny",
        229385,
        "https://p.scdn.co/mp3-preview/4bdda5bf525fb90942114644ab19604813ba23aa"
      ],
      [
        "6kCU6i8iRrAAmJJ8Sj4JYC",
        "Nắng có mang em về",
        "Shartnuss, Tr.D, Phankeo",
        254304,
        "https://p.scdn.co/mp3-preview/d6c1e55d02fd1f21e14a1b54cb5b1698d062ba9b"
      ],
      [
        "55Eo6NDkVhSRBonrT16kXM",
        "Đến Đây Bên Anh",
        "Cloud 5, Dangrangto",
        241035,
        "https://p.scdn.co/mp3-preview/afdf0eed46cf156d81237718960e1ea3941c506f"
      ],
      [
        "4s5qAgRqUlN57EE4sgo5H3",
        "Wrong Times (Remake)",
        "YoungPuppy, Dangrangto",
        214629,
        "https://p.scdn.co/mp3-preview/0e5cf0398cf411d3eeed17f78f4207268c6b21b2"
      ],
      [
        "0wvpRHXXuImyrccNEPAXBo",
        "Người Im Lặng Gặp Người Hay Nói",
        "HIEUTHUHAI",
        256000,
        "https://p.scdn.co/mp3-preview/f99fe581c732a0bce65a4cdd53871537ff2e22e3"
      ],
      [
        "3T7XHOdRcyhKU3QCB6kZG3",
        "chẳng phải tình đầu sao đau đến thế",
        "MIN, Dangrangto, antransax",
        283333,
        "https://p.scdn.co/mp3-preview/d9c61aaec16bd618ab5e3a37ceb195241abbff12"
      ],
      [
        "7uUuftbcr94tzGOCJSM25u",
        "In Love",
        "Low G, JustaTee",
        200923,
        "https://p.scdn.co/mp3-preview/b6d6878a0668ca0980479ba4a27c7985d4689662"
      ],
      [
        "5XfGQZA0ioQAWUjlyJRcHc",
        "1000 Ánh Mắt",
        "Shiki, Obito",
        152000,
        "https://p.scdn.co/mp3-preview/04b889f5063e43651400adb758aab2fd711709d7"
      ],
      [
        "6mKMGpkgP2cH5gmqILWe7b",
        "vết thương",
        "Fishy",
        261617,
        "https://p.scdn.co/mp3-preview/09f4c6918217ec1631722cedb2cd5af0d2335d31"
      ],
      [
        "2Pwou3Q2Cf59RxdX2V6MgV",
        "Có Đôi Điều",
        "Shiki",
        174000,
        "https://p.scdn.co/mp3-preview/0ace754d06fc6fc7665cce83a500ae970b2afacd"
      ],
      [
        "65st6HfPZyxq1RNTvqSIos",
        "Thu Đợi",
        "Wren Evans, itsnk",
        310833,
        "https://p.scdn.co/mp3-preview/f4814ceccce5d2a1cd3bd26eafaf953b604fa3ae"
      ],
      [
        "3Ids3RXurYBgySph53qWnB",
        "Từng Ngày Yêu Em",
        "buitruonglinh",
        225882,
        "https://p.scdn.co/mp3-preview/a19495ad039bccdc9c176525613e320c7bcfa513"
      ],
      [
        "6GUKRhIsWxA7VuZW8MKQLG",
        "Không Thời Gian",
        "Dương Domic",
        217731,
        "https://p.scdn.co/mp3-preview/8b5cfd6e8f347b5d56445143e4708486f8d5914e"
      ],
      [
        "7mblTCdc14ylJ1JW71MODb",
        "Giờ Thì",
        "buitruonglinh",
        234166,
        "https://p.scdn.co/mp3-preview/7745172777d9330a86246c634b47eba71d006baf"
      ],
      [
        "4MCP9l0QB9YN2LCkIy8mz4",
        "Dạo Này",
        "Obito",
        284288,
        "https://p.scdn.co/mp3-preview/f5da321e48c0d3c810e27b64cae85c4a0deb0f25"
      ],
      [
        "50xuQI5QlXggFKpq66IBON",
        "Sandwich & Story",
        "MONO, EmceeDan",
        235658,
        "https://p.scdn.co/mp3-preview/8738f2ba3e400641dba4e7c57cdd9a1b6f18ce2f"
      ],
      [
        "0QPdjsMOUhwouq1NS3HwfQ",
        "Coming Up Roses",
        "Harry Styles",
        248866,
        "https://p.scdn.co/mp3-preview/03a64c71a3d7477335cd39a069e0e175e65798b6"
      ],
      [
        "0a32EBPjqAe47cYDPE5Ia5",
        "Em (feat. SOOBIN)",
        "Binz, SOOBIN",
        296983,
        "https://p.scdn.co/mp3-preview/694b8fc73abb790b2579925255d6d77149401a45"
      ],
      [
        "36fgG6NiEuQXznNgf5y2Ck",
        "một bài hát không vui mấy - Extended Version",
        "T.R.I, Dangrangto, DONAL",
        235315,
        "https://p.scdn.co/mp3-preview/6a9b38a2cc869d888b7cb6208f56c794943e6bbe"
      ],
      [
        "3y66li7DIrH7HLKIZzxR5H",
        "Lễ Đường",
        "Kai Đinh",
        249301,
        "https://p.scdn.co/mp3-preview/ae1ef918c617718af6382223aac4ad239eee43a4"
      ],
      [
        "5DB1UwivnS4gmcZ27TiYnE",
        "Người Đầu Tiên",
        "Juky San, buitruonglinh",
        215901,
        "https://p.scdn.co/mp3-preview/d2dbd52a0af94c04050bae472fbdac8014067e29"
      ],
      [
        "7zJ6yuuOnjjRqbKv1zfCAl",
        "một đời",
        "14 Casper, Bon Nghiêm, buitruonglinh",
        328240,
        "https://p.scdn.co/mp3-preview/9b80e788ce7b62bfbed9615ccb03e3dea5d48084"
      ],
      [
        "1LxaXT8hwdBWSNpOqTjF8R",
        "giá như",
        "SOOBIN",
        223200,
        "https://p.scdn.co/mp3-preview/f4b1278d1bb6eaa1fbb135f9f38a8c8e285a3179"
      ],
      [
        "6cc5PzJUddXskJGHJINw9F",
        "DANCING IN THE DARK",
        "SOOBIN",
        227458,
        "https://p.scdn.co/mp3-preview/0f09679f4825065cae7668f5d30c21ee6d2eeeb3"
      ],
      [
        "06Jxxbxy5xMPI2M74t7xBa",
        "hoá ra…",
        "GREY D",
        204137,
        "https://p.scdn.co/mp3-preview/676d4321dd5a9ed15de08903ca7db506c204b953"
      ],
      [
        "498g7npirihKT5MPdVSfb0",
        "Phonecert",
        "Hoàng Dũng",
        206293,
        "https://p.scdn.co/mp3-preview/542bc18271b06faf7e561808b2e08143e8faefe2"
      ],
      [
        "3bgnrHHwyYRtz3ykzAVImy",
        "Tarantino",
        "LISA",
        171104,
        "https://p.scdn.co/mp3-preview/1fcd70a1ac1cb767da9402e6f5e1da01d6872830"
      ],
      [
        "6ELX356o21U28T73ZxruUj",
        "Tìm Em (feat. Bảo Anh)",
        "Hngle, Bảo Anh",
        274589,
        "https://p.scdn.co/mp3-preview/cefd18946df8116fc5ea3aed8e7de02d02357b03"
      ],
      [
        "3A9A7mfVDVm3rrS9SMGhg5",
        "Hư không",
        "Kha",
        354782,
        "https://p.scdn.co/mp3-preview/de4aa5f83f48615442022fabd0582c4f852f9076"
      ],
      [
        "0JF65tQ1nQxBHFzs5IVn8o",
        "toidaidot",
        "GREY D",
        196172,
        "https://p.scdn.co/mp3-preview/898c02acdf1f76ba23df37c7b51d17422825f6f8"
      ],
      [
        "5wYQC7AuxV8ROALWcbVNxc",
        "Giữ Anh Cho Ngày Hôm Qua",
        "Hoàng Dũng, Rhymastic, Lelarec",
        290634,
        "https://p.scdn.co/mp3-preview/e07b083d739674263b1ecc5e9a3527514611b661"
      ],
      [
        "5LuyL5o2BcFKK4FOJLYsSy",
        "Nằm Bên Anh",
        "Minh Đinh, Hà An Huy",
        209777,
        "https://p.scdn.co/mp3-preview/9f87bdcb27bf224bae0bd975787421c0afb86842"
      ],
      [
        "1DVYafsLmcQySKkJnY4RCs",
        "Phép Màu - Đàn Cá Gỗ Original Soundtrack",
        "MAYDAYs, Minh Tốc & Lam",
        266666,
        "https://p.scdn.co/mp3-preview/6dd33cc551336b94d0bfbb69b588d277570461dc"
      ],
      [
        "4nyoalDFgUaZOzIKqj3aS5",
        "Ngàn Năm Ánh Sáng",
        "Đặng Vĩnh Thịnh, BMZ, Nguyễn Trung Đức",
        214438,
        "https://p.scdn.co/mp3-preview/1b45cad247197344f33f3accc359377544cb3dbc"
      ],
      [
        "56LSZ1PFm7nOo734RfbEDo",
        "TIẾC CHO EM",
        "RHYDER",
        256008,
        "https://p.scdn.co/mp3-preview/8dff45dfd5f44a2d2b521585ce0de4af75e5259d"
      ],
      [
        "3W77mLoXjQEkNjxvYRifjG",
        "tâm trí lang thang",
        "Ánh Sáng AZA, Negav",
        237931,
        "https://p.scdn.co/mp3-preview/63ec73657dc2a2600b489e12e2eaee5b7895722a"
      ],
      [
        "1enwoOU8CFAp9D3TY475sh",
        "Kho Báu",
        "(S)TRONG",
        196753,
        "https://p.scdn.co/mp3-preview/e5c40421e6d4b17b392a2dbda36d8ee229aa1a34"
      ],
      [
        "4M0JP3vybYgPQSnIvPrRuW",
        "Ác Mộng Đẹp",
        "Đạt G",
        301714,
        "https://p.scdn.co/mp3-preview/20f94feed5ac4044052e672052b1e060b7f36751"
      ],
      [
        "5WkuMbkHX7yR7nnBKCn7tV",
        "vạn vật như muốn ta bên nhau",
        "RIO",
        185625,
        "https://p.scdn.co/mp3-preview/5460567c106f5e2d109f4140ebde2c6d6216f184"
      ],
      [
        "0t8g66pWghsU8MphjUQIdg",
        "Cảm Ơn Người Đã Thức Cùng Tôi",
        "Phùng Khánh Linh, 30 Pictures",
        293500,
        "https://p.scdn.co/mp3-preview/567ee168c88e9545a274006814b50bb20c4a8353"
      ],
      [
        "226ljdOTLM2clGpm4mZvAm",
        "Love is",
        "Dangrangto",
        266758,
        "https://p.scdn.co/mp3-preview/732ed30f39119286f029874abdaae92dd680ebcf"
      ],
      [
        "02HyFYmpzt02VJ8k0CqxKj",
        "Ain't In LA",
        "ADÉLA",
        184927,
        "https://p.scdn.co/mp3-preview/a3d0119e3182fbb19636c2a44737fa3e0b71f939"
      ],
      [
        "1ApIGNgp1azc0qB61x4GzG",
        "Không Buông",
        "Hngle, Ari",
        174866,
        "https://p.scdn.co/mp3-preview/b9e75f034130a8e380586cd06a3e407528550f39"
      ]
    ]
  },
  "37i9dQZF1DX4g8Gs5nUhpp": {
    "title": "V-Pop Không Thể Thiếu",
    "coverUrl": "https://image-cdn-ak.spotifycdn.com/image/ab67706f0000000140fc96dd97ec92ddc5778e03",
    "rows": [
      [
        "1ApIGNgp1azc0qB61x4GzG",
        "Không Buông",
        "Hngle, Ari",
        174866,
        "https://p.scdn.co/mp3-preview/b9e75f034130a8e380586cd06a3e407528550f39"
      ],
      [
        "2dPJtlvoa3GDowCh035M8P",
        "Nếu Những Tiếc Nuối",
        "Vũ.",
        260488,
        "https://p.scdn.co/mp3-preview/712b5605df31b8924bace2159715c2c9b7add5c1"
      ],
      [
        "73RcFjiDtStfP3GCW44vJu",
        "Ngày Rời Chuyến Bay",
        "Minh Huy, Pinny",
        229385,
        "https://p.scdn.co/mp3-preview/4bdda5bf525fb90942114644ab19604813ba23aa"
      ],
      [
        "6mKMGpkgP2cH5gmqILWe7b",
        "vết thương",
        "Fishy",
        261617,
        "https://p.scdn.co/mp3-preview/09f4c6918217ec1631722cedb2cd5af0d2335d31"
      ],
      [
        "3J3nv18iIrOhca1ZWNeuyW",
        "Đã Lỡ Yêu Em Nhiều",
        "JustaTee",
        261105,
        "https://p.scdn.co/mp3-preview/3e2b81c1239cc825fac6c47a68ee7aeee5d73a6b"
      ],
      [
        "5DB1UwivnS4gmcZ27TiYnE",
        "Người Đầu Tiên",
        "Juky San, buitruonglinh",
        215901,
        "https://p.scdn.co/mp3-preview/d2dbd52a0af94c04050bae472fbdac8014067e29"
      ],
      [
        "0a32EBPjqAe47cYDPE5Ia5",
        "Em (feat. SOOBIN)",
        "Binz, SOOBIN",
        296983,
        "https://p.scdn.co/mp3-preview/694b8fc73abb790b2579925255d6d77149401a45"
      ],
      [
        "4TyQKEifYDWTfTSRwpxlYI",
        "Bông Hoa Đẹp Nhất",
        "Quân A.P",
        315311,
        "https://p.scdn.co/mp3-preview/43eb59272ceb16484a14f36633b678a8f3abe0a8"
      ],
      [
        "5KYv3kORBKUmVEoqbRRWxt",
        "Từng Là Của Nhau",
        "Bảo Anh, Táo",
        269473,
        "https://p.scdn.co/mp3-preview/60339b8f23b8dce9a8962ce8d932c6b984cade18"
      ],
      [
        "4CUvVaAYuXtvYURLFz7EIL",
        "Chuyện Đôi Ta (feat. Muộii)",
        "Emcee L (Da LAB), Da LAB, Muộii (Starry Night)",
        208048,
        "https://p.scdn.co/mp3-preview/60f2890723d368b51c9a44ae49a444253c139b7f"
      ],
      [
        "6Qwl74olNi1rl65FNxG5We",
        "Và Thế Giới Đã Mất Đi Một Người Cô Đơn",
        "marzuz, Changg",
        201176,
        "https://p.scdn.co/mp3-preview/f5bec4ef9b595a32658446c4ec69f09b9a00d81a"
      ],
      [
        "1fFvYVg1v3rpUSqKNCUh7b",
        "Người Bình Thường",
        "Vũ Cát Tường",
        284600,
        "https://p.scdn.co/mp3-preview/79121f907cc901615dc40f10a968cc7bc54b2ba3"
      ],
      [
        "2daxUR0gVJr2dOmOtYvW8R",
        "Anh Đã Không Biết Cách Yêu Em",
        "Quang Đăng Trần",
        245750,
        "https://p.scdn.co/mp3-preview/2464a41df9871caf62c36bb0d2568ef2b970a189"
      ],
      [
        "0wvpRHXXuImyrccNEPAXBo",
        "Người Im Lặng Gặp Người Hay Nói",
        "HIEUTHUHAI",
        256000,
        "https://p.scdn.co/mp3-preview/f99fe581c732a0bce65a4cdd53871537ff2e22e3"
      ],
      [
        "4CVxKSRLUxqUuj2z9vn4fS",
        "Xin Đừng Lặng Im",
        "SOOBIN",
        268376,
        "https://p.scdn.co/mp3-preview/5a2fba649cf2e35c1484100c56b7bd6dc77d25c1"
      ],
      [
        "5kJMW3pK49PvQDtpVryHf5",
        "Forget About Her",
        "JustaTee",
        217500,
        "https://p.scdn.co/mp3-preview/0e5d9f7b8672901062e873ba4e0cd322da873217"
      ],
      [
        "72NMPuJCRsOUoXQJdzVfdo",
        "Track 06",
        "Tyronee, VSTRA, Obito",
        165161,
        "https://p.scdn.co/mp3-preview/577f578c9bee1e6c0d5ea401bd44a1d383717954"
      ],
      [
        "2ZBi1KpCR0grEWRNgySqwg",
        "Buông",
        "Hngle",
        205171,
        "https://p.scdn.co/mp3-preview/d7d091327c3c1a74e769d8c1dec15b5dd709e722"
      ],
      [
        "6cc5PzJUddXskJGHJINw9F",
        "DANCING IN THE DARK",
        "SOOBIN",
        227458,
        "https://p.scdn.co/mp3-preview/0f09679f4825065cae7668f5d30c21ee6d2eeeb3"
      ],
      [
        "5BTzf3doGTigDIYUFtbkI9",
        "Sinh Ra Đã Là Thứ Đối Lập Nhau (feat. Badbies)",
        "Emcee L (Da LAB), Da LAB, Badbies",
        234168,
        "https://p.scdn.co/mp3-preview/ef23ebead5ba14e99915a524f602703bfd2b3580"
      ],
      [
        "1uiqiUzPn2EJpvHDy84PEZ",
        "KHÔNG ĐAU NỮA RỒI",
        "EM XINH \"SAY HI\", Orange, Mỹ Mỹ, 52Hz, Châu Bùi, Pháp Kiều",
        291268,
        "https://p.scdn.co/mp3-preview/3871a7876e0c3fd41308366393494f99c8418c8b"
      ],
      [
        "4inMQ83GNpQ2OHDredH5hW",
        "24h",
        "Lyly",
        257000,
        "https://p.scdn.co/mp3-preview/6b010496e5292c87e77cd0429583ab8461d3f81a"
      ],
      [
        "0e6fZkLArSmDIHnZcIua7t",
        "Không Yêu Em Thì Yêu Ai?",
        "Vũ., Low G",
        232647,
        "https://p.scdn.co/mp3-preview/8d13ca194407b8d250db9a1a90fae6fee69eded6"
      ],
      [
        "6GM4ZOBDcDroldUxI8GZ2B",
        "Ai Ngoài Anh",
        "VSTRA, Tyronee",
        199000,
        "https://p.scdn.co/mp3-preview/56ecc2acb792f523de707204f3c06b44580af3bc"
      ],
      [
        "27Z9T0mSWHYWSj9SNOGvyt",
        "Thằng Điên",
        "JustaTee, Phương Ly",
        234000,
        "https://p.scdn.co/mp3-preview/3afe0fb96801400693d36005eb356ede28707c53"
      ],
      [
        "41DlPJXKTCypXdf2eSqa03",
        "bình yên",
        "Vũ., Binz",
        195974,
        "https://p.scdn.co/mp3-preview/109f6cd9c0e5c8aa8840950a8e66352e8b859c76"
      ],
      [
        "4nyoalDFgUaZOzIKqj3aS5",
        "Ngàn Năm Ánh Sáng",
        "Đặng Vĩnh Thịnh, BMZ, Nguyễn Trung Đức",
        214438,
        "https://p.scdn.co/mp3-preview/1b45cad247197344f33f3accc359377544cb3dbc"
      ],
      [
        "31VNCmwspR7nVJ6kruUuJt",
        "Đừng Làm Trái Tim Anh Đau",
        "Sơn Tùng M-TP",
        279208,
        null
      ],
      [
        "7q1qYSyRkGT4ZaCc2ZQihP",
        "Em Còn Nhớ Anh Không - Remastered",
        "Hoàng Tôn, Koo",
        251786,
        "https://p.scdn.co/mp3-preview/0e700605a2a6c0830f97f8f731f72cccba1a6bf3"
      ],
      [
        "3gLRyMbg5nWLcuKD46Uz72",
        "Anh Là Ai",
        "Phương Ly",
        257013,
        "https://p.scdn.co/mp3-preview/cc210123ffa87412cbf86d128490ff88d9728d40"
      ],
      [
        "6kCU6i8iRrAAmJJ8Sj4JYC",
        "Nắng có mang em về",
        "Shartnuss, Tr.D, Phankeo",
        254304,
        "https://p.scdn.co/mp3-preview/d6c1e55d02fd1f21e14a1b54cb5b1698d062ba9b"
      ],
      [
        "226ljdOTLM2clGpm4mZvAm",
        "Love is",
        "Dangrangto",
        266758,
        "https://p.scdn.co/mp3-preview/732ed30f39119286f029874abdaae92dd680ebcf"
      ],
      [
        "1r9gNSD1WUFscqTSA2Rcet",
        "Hẹn Lần Sau",
        "MAYDAYs",
        219403,
        "https://p.scdn.co/mp3-preview/6a2810422d0aaa1c065b8f5da537e84cb0a487a7"
      ],
      [
        "0GXZXSDFSbJjqdGifjSaig",
        "Sớm Như Vậy",
        "buitruonglinh",
        220893,
        "https://p.scdn.co/mp3-preview/4d62f3b15de28ab1d99b46ee26e9fdbbea8e201e"
      ],
      [
        "5wYQC7AuxV8ROALWcbVNxc",
        "Giữ Anh Cho Ngày Hôm Qua",
        "Hoàng Dũng, Rhymastic, Lelarec",
        290634,
        "https://p.scdn.co/mp3-preview/e07b083d739674263b1ecc5e9a3527514611b661"
      ],
      [
        "2Uw9vhm7aQKXFFsiu3Zw5f",
        "Tại Sao Em Buông",
        "Duniverse",
        177567,
        "https://p.scdn.co/mp3-preview/e59397e8fa1af9e25659197dc39ae01916b3002f"
      ],
      [
        "7uUuftbcr94tzGOCJSM25u",
        "In Love",
        "Low G, JustaTee",
        200923,
        "https://p.scdn.co/mp3-preview/b6d6878a0668ca0980479ba4a27c7985d4689662"
      ],
      [
        "5WkuMbkHX7yR7nnBKCn7tV",
        "vạn vật như muốn ta bên nhau",
        "RIO",
        185625,
        "https://p.scdn.co/mp3-preview/5460567c106f5e2d109f4140ebde2c6d6216f184"
      ],
      [
        "4M0JP3vybYgPQSnIvPrRuW",
        "Ác Mộng Đẹp",
        "Đạt G",
        301714,
        "https://p.scdn.co/mp3-preview/20f94feed5ac4044052e672052b1e060b7f36751"
      ],
      [
        "49kZuPsl8pXRJJGHmwRuW7",
        "Bầu Trời Mới",
        "Da LAB, Minh Tốc & Lam",
        262495,
        "https://p.scdn.co/mp3-preview/bca2695758007c5619b9a09a4c24e33ac4d366fd"
      ],
      [
        "2qrpmvkxE0oz78ym1LEvXd",
        "Kho Báu (with Rhymastic)",
        "(S)TRONG, Rhymastic",
        217674,
        "https://p.scdn.co/mp3-preview/9b3a9d750e0284692de1c988765f77ff2490d18c"
      ],
      [
        "6iXGivPFpsqKmrINhIbPvx",
        "Buồn Thì Cứ Khóc Đi",
        "Lynk Lee",
        222314,
        "https://p.scdn.co/mp3-preview/8321916f919c0511051863108ba13b66a0f9be47"
      ],
      [
        "36fgG6NiEuQXznNgf5y2Ck",
        "một bài hát không vui mấy - Extended Version",
        "T.R.I, Dangrangto, DONAL",
        235315,
        "https://p.scdn.co/mp3-preview/6a9b38a2cc869d888b7cb6208f56c794943e6bbe"
      ],
      [
        "6ELX356o21U28T73ZxruUj",
        "Tìm Em (feat. Bảo Anh)",
        "Hngle, Bảo Anh",
        274589,
        "https://p.scdn.co/mp3-preview/cefd18946df8116fc5ea3aed8e7de02d02357b03"
      ],
      [
        "4fj4Jn4nw8fGX8xdbCntJf",
        "Sau Cơn Mưa",
        "CoolKid, RHYDER",
        154756,
        "https://p.scdn.co/mp3-preview/7701cf7a68c8c44f0047ac80c13b79513eb13b44"
      ],
      [
        "6CTdPSNvUYw7UjerVIkUia",
        "xương rồng (intro)",
        "Dangrangto, DONAL",
        245040,
        "https://p.scdn.co/mp3-preview/86f28bd9e4d2c7904c92ccb5d756195a459f54a7",
        [
          "PWRlaRB2F_g",
          "WET10yicOZo",
          "mL7gywVSWSY",
          "LH57l504oTM",
          "hElUHb57iy4",
          "m8r2ACp2ebA"
        ]
      ],
      [
        "1DVYafsLmcQySKkJnY4RCs",
        "Phép Màu - Đàn Cá Gỗ Original Soundtrack",
        "MAYDAYs, Minh Tốc & Lam",
        266666,
        "https://p.scdn.co/mp3-preview/6dd33cc551336b94d0bfbb69b588d277570461dc"
      ],
      [
        "0669gFIK8dYK9GGQ0K0QNF",
        "Tràn Bộ Nhớ",
        "Dương Domic",
        172500,
        "https://p.scdn.co/mp3-preview/da7b3a924e7261bb83f0fe07ff3b3afc77baef60"
      ],
      [
        "0s7RyyUlQfd8mnnboHe18n",
        "Hẹn Gặp Em Dưới Ánh Trăng",
        "MANBO, HIEUTHUHAI, HURRYKNG",
        222000,
        "https://p.scdn.co/mp3-preview/a375cf2f4ec5c4dddc4b8d4360fc76faeb9dc7f3"
      ],
      [
        "48SDjh34zzai5fZMbvoqUb",
        "Gói Con Tim Làm Quà - Bò Sữa Bay Original Soundtrack",
        "Nguyễn Hùng, Mounter",
        243473,
        "https://p.scdn.co/mp3-preview/d2fbb2e0ccaa1191066f7657c7c8e07aeb0722a7"
      ]
    ]
  },
  "37i9dQZF1DX9tPFwDMOaN1": {
    "title": "K-Pop ON! (온)",
    "coverUrl": "https://image-cdn-fa.spotifycdn.com/image/ab67706f00000001d9e1c78d89a871a89873bb68",
    "rows": [
      [
        "62pmQMfcm1leFyeKRfSaDq",
        "Angel Bite",
        "TOMORROW X TOGETHER",
        153000,
        "https://p.scdn.co/mp3-preview/2d5bfe1d66e0dc4d5b9ea2b44c5c27f7ed72ef78"
      ],
      [
        "6GNvsmhrkdPp5skYLq42nY",
        "With",
        "RESCENE",
        191000,
        "https://p.scdn.co/mp3-preview/fa1bff1e805f5323637dec1d63e163322b8ad40d"
      ],
      [
        "2DpMn9r9LPpa5PaR4XGFBP",
        "UP",
        "ATEEZ",
        206320,
        "https://p.scdn.co/mp3-preview/15e31dfe146dc5bb9ff846f74e9b5ee2289c6d29"
      ],
      [
        "31Gndi8mnwk7l2iVp2B82c",
        "Bananas",
        "LNGSHOT",
        165948,
        "https://p.scdn.co/mp3-preview/1261f1ae63833c928d39fe888b448c28b7b28cd7"
      ],
      [
        "25aPAxdjuY65ndMA0Q4O8X",
        "Boogie Woogie",
        "NCT DREAM",
        192133,
        "https://p.scdn.co/mp3-preview/bf4051fdae47d9d486c8ffb1ac1e1c1385479a6b"
      ],
      [
        "39sjfpQLGBJnvwTox6LLkn",
        "Looks Can Kill",
        "IVE",
        195559,
        "https://p.scdn.co/mp3-preview/799953328c717276ac971b57ec2aa1d006da3eae"
      ],
      [
        "57s8MbRMoOsGl5WPdBw7k5",
        "Darling",
        "D.O.",
        248000,
        "https://p.scdn.co/mp3-preview/95db1479265725316c233874ca6b0d8d5c9bff80"
      ],
      [
        "2O9bMJticxbQ8FH3NiQ7Xh",
        "Catch Catch",
        "YENA",
        180000,
        "https://p.scdn.co/mp3-preview/518aeeeee334808c1190ddcfc3b8dc21f873b15e"
      ],
      [
        "5PvLNQRNRj61y3CU4SFIY4",
        "NEON",
        "A2O LITE, A2O",
        208000,
        "https://p.scdn.co/mp3-preview/e6927d738f8e620590672727be3bb91de12a6dcf"
      ],
      [
        "0SqDNsDiJyvrbXGsIvt0hN",
        "ADDICTED",
        "JISOO",
        179062,
        "https://p.scdn.co/mp3-preview/a1ba4f80628534be193aa4afcbf8900a29c4891c"
      ],
      [
        "0pMoUGdpD8nupNP1mSdZUn",
        "You’re Under Arrest",
        "ILLIT",
        181911,
        "https://p.scdn.co/mp3-preview/289c7ac42f3858a230fd02012aba74feb32db777"
      ],
      [
        "7It5Iy4mnJWMhESt7qfipt",
        "DESERVE",
        "BABYMONSTER",
        189986,
        "https://p.scdn.co/mp3-preview/9d39c289b719b5573278a63934e1b8961ea91012"
      ],
      [
        "6PhiK9i3MgfOCqbAsYMmaE",
        "Happiest",
        "Mark Lee",
        171069,
        "https://p.scdn.co/mp3-preview/b887a30bfda4de2739f7895a8aefdec233f4a97e"
      ],
      [
        "5JaMKAodzzLdFM2ARRTXb9",
        "Drip",
        "ATEEZ",
        181790,
        "https://p.scdn.co/mp3-preview/a3bbebe8366b4311176b142601af99defd7a72ba"
      ],
      [
        "3bgnrHHwyYRtz3ykzAVImy",
        "Tarantino",
        "LISA",
        171104,
        "https://p.scdn.co/mp3-preview/1fcd70a1ac1cb767da9402e6f5e1da01d6872830"
      ],
      [
        "2fCwv2ppU5nTRTckomIGsd",
        "REDRED",
        "CORTIS",
        163001,
        "https://p.scdn.co/mp3-preview/06fb2bb357494081a5b8e753e9c56ccc83520f11"
      ],
      [
        "6F0vhKF4fy9WQi39JPQnCv",
        "긴 소원 (Birthday Wish)",
        "NMIXX",
        200000,
        "https://p.scdn.co/mp3-preview/fbdd3f6a4caeb1e02c9f3ba8a0c10e29d3287f8c"
      ],
      [
        "5jC3lBWBcVdby76sqWwqAE",
        "Insomnia",
        "RIIZE",
        194533,
        "https://p.scdn.co/mp3-preview/0d43db20afa2f7a12b448c36310946c11d197645"
      ],
      [
        "3lTdjfpGVeYLeHfrczXw1a",
        "seesaw (Feat. IU)",
        "Crush, IU",
        181000,
        "https://p.scdn.co/mp3-preview/f7bbca6bcabf82e1a465529fd3ad9ff696b0ada5"
      ],
      [
        "1pU7ywmV4nJsgJcnuPMLyw",
        "CRASH",
        "ALLDAY PROJECT",
        172978,
        "https://p.scdn.co/mp3-preview/39be46480b7dcfa1cc54ac54b05de5da6ef0ea36"
      ],
      [
        "6BWxQgYLrm70Vo6XDsMONU",
        "Illusion",
        "ONEW",
        157000,
        "https://p.scdn.co/mp3-preview/d8504f35447b25d667dece751636e5b5c6d2ed5d"
      ],
      [
        "3P2MygdWs8lorZnwV3KrsJ",
        "GO HARD",
        "MEOVV",
        187833,
        "https://p.scdn.co/mp3-preview/12a60f9554bc707b80d74421e7bc5b073878fbbb"
      ],
      [
        "5zacvTOytsVSZneiZT5J7u",
        "Come into my world!",
        "WOODZ",
        204018,
        "https://p.scdn.co/mp3-preview/39fee381a083fd36629538a9c381effaff04fc9f"
      ],
      [
        "1VWiDyYTrqQhhmnWANWkFa",
        "SaWaDiKa",
        "LISA",
        188531,
        "https://p.scdn.co/mp3-preview/3f5b29adf9f673b9f985c1976c26f5820649d711"
      ],
      [
        "0r2JVOjI7H1jhXzXBOorKu",
        "Bloody Paradise",
        "ENHYPEN",
        131200,
        "https://p.scdn.co/mp3-preview/b2a5aef7382a5ae4e94528c79d44100120f71d93"
      ],
      [
        "71QaFkKKm3tbsWdwwuX9pI",
        "Dime Girl (Feat. NOWIMYOUNG)",
        "YENA, NOWIMYOUNG",
        148000,
        "https://p.scdn.co/mp3-preview/38da9f4c6da4b296a3323e488aa132eb2ce8f05f"
      ],
      [
        "55UDXtbNJBAdTdUdbRu8T3",
        "BAD",
        "ATEEZ",
        156034,
        "https://p.scdn.co/mp3-preview/f63a7c3a097e6a26567e782a32b91e48dacee70d"
      ],
      [
        "1uH8RqO7kx4je1VS91Oe02",
        "Star Trace",
        "PLAVE",
        179000,
        "https://p.scdn.co/mp3-preview/24ff83deadfd04f478a2adf043711174fbfe74a8"
      ],
      [
        "1ZyTTzndFMzzZUtOpKaqN7",
        "FALLEN ANGEL",
        "JENNIE",
        199166,
        "https://p.scdn.co/mp3-preview/699f24dbd5b0b43fd02ebfc65d441926aaf696bf"
      ],
      [
        "5MOIAV008posdOGmxiJBsi",
        "Made My Night",
        "LE SSERAFIM",
        126000,
        "https://p.scdn.co/mp3-preview/87da6c3979f7288d977f961158e582cc7746ece2"
      ],
      [
        "3kcGkOmFXtaFjVdz7ge1WL",
        "I SPY",
        "NCT WISH",
        185000,
        "https://p.scdn.co/mp3-preview/2036daddd1180dc3d3f66366b2c3ab930aa247ee"
      ],
      [
        "20QSTolol0EyLCVoOmGgAs",
        "new trick",
        "ROSÉ",
        182582,
        "https://p.scdn.co/mp3-preview/e6cd52e0f695eb52584884637d38b3da5ac32fc7"
      ],
      [
        "1difmbWM3MPS6GpydyChS1",
        "TATA",
        "Loco, MINAMI",
        163933,
        "https://p.scdn.co/mp3-preview/cd8e5503af02524e04580808848b03353c9c87dd"
      ],
      [
        "7Jpb9OejYYIwsBIVQwceRy",
        "SUN KISS",
        "TUIDE",
        181000,
        "https://p.scdn.co/mp3-preview/0a2206d65919b4f7f0c7582bf8ff1d0cbea9502b"
      ],
      [
        "2oR7jPvWPC08Su4KYmKR3O",
        "LEMONADE",
        "aespa",
        187000,
        "https://p.scdn.co/mp3-preview/d013279655c524737c4b150432c44338833cb6bb"
      ],
      [
        "22roUAQiFGI1Gug73QMHzl",
        "Kick Off The Wall (Feat. iann dior)",
        "KickFlip, iann dior",
        180000,
        "https://p.scdn.co/mp3-preview/f6a6f3b0c64558b668ea4a688db68eaf3840c41e"
      ],
      [
        "5fpxAkg76WAje8y1RPNEQ3",
        "This & That",
        "Stray Kids",
        185000,
        "https://p.scdn.co/mp3-preview/9a95b71509c310e5ec24d1896ecb59fc12033820"
      ],
      [
        "2BLHTFy1rAtYwmm0uEFAuj",
        "ICONIC HEART - Korean Version",
        "Hearts2Hearts",
        189000,
        "https://p.scdn.co/mp3-preview/31f24170f10b03d2008acbeaa83ad2e823ff917e"
      ],
      [
        "3U7iIHygNSOcjcL98KwHQg",
        "ANIMAL",
        "BOYNEXTDOOR",
        146551,
        "https://p.scdn.co/mp3-preview/b23135d3c48a6c1770154d1a5317eff629935884"
      ],
      [
        "0oFpuvfX2uwcuIGTMJr2kt",
        "Hit 'Em",
        "MEOVV",
        168375,
        "https://p.scdn.co/mp3-preview/6bb15a94ebdd3f4adeb56b4a87d512f6949c775f"
      ],
      [
        "3cLXrotzCjYCkN73PewALM",
        "Good Goodbye",
        "HWASA",
        223000,
        "https://p.scdn.co/mp3-preview/4bb289e4ae84baaac442e1faad287e8de84a5bf8"
      ],
      [
        "4H0NRY1CSAKgV7przexSxY",
        "Obsessed with Youth",
        "Xdinary Heroes",
        195540,
        "https://p.scdn.co/mp3-preview/50f41d395c54af96bdd3433583571c24af64fa79"
      ],
      [
        "1D5L58KLBbceOynTP4DQnY",
        "It's Me",
        "ILLIT",
        138284,
        "https://p.scdn.co/mp3-preview/e39f25026abf5dfea9b88f32ac7a9a144741a500"
      ],
      [
        "1zyNO73bPNPC6KBi3raNmZ",
        "CLICK",
        "JISOO",
        159095,
        "https://p.scdn.co/mp3-preview/c41abed6c94df3735766be1ec2e291e666b18ef9"
      ],
      [
        "0Yyh9XpPntsMhbJcC80VfH",
        "BOYFRIEND",
        "HOSHI",
        151000,
        "https://p.scdn.co/mp3-preview/a2609b29f2d0c24acfd666da0abf23e4263d2321"
      ],
      [
        "0soE3o6dUx6YiSzpUkfyBE",
        "MONEYMONEYMONEY",
        "CORTIS",
        139883,
        "https://p.scdn.co/mp3-preview/94d263ec6dc9fdf6195462029197f7c576d13212"
      ],
      [
        "6Ja4MH8qIfhVABsb9Kxjjr",
        "DDI RO RI",
        "MEOVV",
        195935,
        "https://p.scdn.co/mp3-preview/b4dbd223685c5577ed2832ac856b784fba1dc443"
      ],
      [
        "41d2WjuL0ikRKVjxmL7ZFz",
        "BOOMPALA",
        "LE SSERAFIM",
        176546,
        "https://p.scdn.co/mp3-preview/f456d8689c7c6834b0effb9432f0a7eb83141267"
      ],
      [
        "6uosenLUNFZtOIih5T0qfV",
        "LOVE ATTACK",
        "RESCENE",
        181560,
        "https://p.scdn.co/mp3-preview/a7a604ecd93980b8e200687b9cbebad9db1b9eb9"
      ],
      [
        "6fl4Gu0lJm5hc8FM5JzCZD",
        "ICONIC BY MISTAKE",
        "LE SSERAFIM, ILLIT, KATSEYE",
        177982,
        "https://p.scdn.co/mp3-preview/6688701f422f0aa9747b387d3db26381337798bc"
      ]
    ]
  },
  "37i9dQZEVXbMDoHDwVN2tF": {
    "title": "Top 50 - Global",
    "coverUrl": "https://charts-images.scdn.co/assets/locale_en/regional/daily/region_global_default.jpg",
    "rows": [
      [
        "7MOO89Qv9AV7VZkt5mcqA8",
        "Stop The Wedding!",
        "Ashe",
        199460,
        "https://p.scdn.co/mp3-preview/f7fe3678a39303c44a44bae450f32837f3d1bc90"
      ],
      [
        "3h5T5JypYU7huFiVYhv1dr",
        "BbY WOW",
        "KAROL G, Judeline, rusowsky",
        225834,
        "https://p.scdn.co/mp3-preview/f6ab45a8375c5bcf6f03161edd9f44c1fad501c8"
      ],
      [
        "2sFepQNyl1WjpROruP8bJ0",
        "Housewife",
        "Tate McRae",
        208810,
        "https://p.scdn.co/mp3-preview/724b097d9dc53e0541de27d199adfe3f610944ba"
      ],
      [
        "55pBIZO1cqoldeqpp5WR7H",
        "the cure",
        "Olivia Rodrigo",
        297090,
        "https://p.scdn.co/mp3-preview/cb81ba83e65dc3ec82c8a85d2dca61adeda847fe"
      ],
      [
        "70cHKK8bHAfJrOGVnfRG9J",
        "Nicole Kidman",
        "ADÉLA",
        181270,
        "https://p.scdn.co/mp3-preview/68bc3cb0611cfe6569ce56eeb025359233168a69"
      ],
      [
        "6U9VpmP3dEinuezxCJ2Zg9",
        "Ain't In LA",
        "ADÉLA",
        184927,
        "https://p.scdn.co/mp3-preview/e2368b512a58a5cfd69000cb14746958e070efdd"
      ],
      [
        "1o9mAOmNm3wT2NdyGV1Ard",
        "Babydoll",
        "Jamie Miller",
        178822,
        "https://p.scdn.co/mp3-preview/aaf6fc2f4516963243325a71453dd8582cb4dacf"
      ],
      [
        "0eAuGrXyGFYwur9ARUe7LJ",
        "Earrings",
        "Malcolm Todd",
        151500,
        "https://p.scdn.co/mp3-preview/20a1469df9f65a51878811bbe49979c418abc1b7"
      ],
      [
        "2FRnf9qhLbvw8fu4IBXx78",
        "Last Christmas",
        "Wham!",
        262960,
        "https://p.scdn.co/mp3-preview/5c6b42e86dba5ec9e8346a345b3a8822b2396d3f"
      ],
      [
        "7qjZnBKE73H4Oxkopwulqe",
        "back to friends",
        "sombr",
        199032,
        "https://p.scdn.co/mp3-preview/daf5f9aeeab319f4cf5c17682d75c18cc1e2ae93"
      ],
      [
        "49j6SvuvWfbEKZKzsHCdLJ",
        "stupid song",
        "Olivia Rodrigo",
        209680,
        "https://p.scdn.co/mp3-preview/e7efd6e9d58979bc860703193212bbcb980d492a"
      ],
      [
        "6VDw2mGBIa4csypjOhS6JT",
        "Suzuki (from GTAVI: The Album)",
        "Fuerza Regida, Grand Theft Auto VI",
        111655,
        "https://p.scdn.co/mp3-preview/d6b6491f153c1da3fee3c88f84207f703d42c247"
      ],
      [
        "0bYg9bo50gSsH3LtXe2SQn",
        "All I Want for Christmas Is You",
        "Mariah Carey",
        241562,
        "https://p.scdn.co/mp3-preview/59b112e6409eb1217909ca1c3f64ce7a64da0138"
      ],
      [
        "2009X8GyWTqyxIdzAEYW6N",
        "The One That Got Away",
        "Katy Perry",
        227333,
        "https://p.scdn.co/mp3-preview/4c37249b9fc2962f5ef829e216314e9caeaee367"
      ],
      [
        "1mKXFLRA179hdOWQBwUk9e",
        "Just Give Me a Reason (feat. Nate Ruess)",
        "P!nk, Nate Ruess",
        242721,
        "https://p.scdn.co/mp3-preview/8f4f290fa153a0235bd689140a17c89063095f15"
      ],
      [
        "2QjOHCTQ1Jl3zawyYOpxh6",
        "Sweater Weather",
        "The Neighbourhood",
        240400,
        "https://p.scdn.co/mp3-preview/877602f424a9dea277b13301ffc516f9fd1fbe7e"
      ],
      [
        "4qW3BbQAwZsrnu8a3ZRdyT",
        "Self Aware",
        "Temper City",
        180740,
        "https://p.scdn.co/mp3-preview/98af5b6b77831ad55b6d1129148745705a311973"
      ],
      [
        "6QFCMUUq1T2Vf5sFUXcuQ7",
        "Beauty And A Beat",
        "Justin Bieber, Nicki Minaj",
        227986,
        "https://p.scdn.co/mp3-preview/7ee90f1ac5d956116da382002302bb6a6b0c0c3c"
      ],
      [
        "7so0lgd0zP2Sbgs2d7a1SZ",
        "Die With A Smile",
        "Lady Gaga, Bruno Mars",
        251667,
        "https://p.scdn.co/mp3-preview/5d962f377ad36292fb39435c9d4d1db7b7ff4e0f"
      ],
      [
        "4DPdJvSMB6hmrjgC5eC85d",
        "Iris",
        "The Goo Goo Dolls",
        289533,
        "https://p.scdn.co/mp3-preview/56aa743b0025372b06faa92e42768ab055f841c1"
      ],
      [
        "0mYXRQpTGjaLJt1l9MY4ps",
        "Man I Need",
        "Olivia Dean",
        184000,
        "https://p.scdn.co/mp3-preview/40bcf10e0f80094095d6e0be0ff1b85268dda0b7"
      ],
      [
        "7ujApz6iFP3PmKIDGcaGbe",
        "Great Expectation",
        "SIENNA SPIRO",
        173975,
        "https://p.scdn.co/mp3-preview/f82f2f3e714a66934fc309e357cbf249ad045f62"
      ],
      [
        "68lbSrXDORS51pmyjZv712",
        "SWIM",
        "BTS",
        159007,
        "https://p.scdn.co/mp3-preview/acafb81cc609de53b9687a40f214f79d828b6947"
      ],
      [
        "3qhlB30KknSejmIvZZLjOD",
        "End of Beginning",
        "Djo",
        159245,
        "https://p.scdn.co/mp3-preview/dcebd3075a93171a92cad9b3228c8c4e80ffcd8d"
      ],
      [
        "4WFgvKVfEhb3IUAFGrutTR",
        "Love Me Not",
        "Ravyn Lenae",
        213466,
        "https://p.scdn.co/mp3-preview/c660e524e84990f7687728af3ba09f9e071e585d"
      ],
      [
        "7bxaFZ1O3cHkgLKMsdC3xR",
        "Loser",
        "Tame Impala",
        223069,
        "https://p.scdn.co/mp3-preview/0015e9347a45b62215447eba657b2fc3ce279d2d"
      ],
      [
        "5XeFesFbtLpXzIVDNQP22n",
        "I Wanna Be Yours",
        "Arctic Monkeys",
        183956,
        "https://p.scdn.co/mp3-preview/07de30bde8363d9ff78b72339245c151f67af451"
      ],
      [
        "7scFxt9VhL4FJwuPSfRlfN",
        "Choosin' Texas",
        "Ella Langley",
        231746,
        "https://p.scdn.co/mp3-preview/f08d08e4bc0225289d4b15c46a846cd9e4ebc146"
      ],
      [
        "4HCOHRCSQelz2GPX8iTamO",
        "Flower In A Hurricane (feat. Tame Impala, SZA, King Gizzard & the Lizard Wizard) [From GTAVI: Original Score]",
        "Justice, Tame Impala, SZA, Grand Theft Auto VI, King Gizzard & The Lizard Wizard",
        224877,
        "https://p.scdn.co/mp3-preview/cb0328e37a27c1825db0ae890ec249f1ec42adbd"
      ],
      [
        "21IYMdzTrzSe191Cy5eMap",
        "Sailor Song",
        "Gigi Perez",
        211978,
        "https://p.scdn.co/mp3-preview/2b82b0fdedc4069da92d96f83dcab0d6fcbaf08a"
      ],
      [
        "3QGsuHI8jO1Rx4JWLUh9jd",
        "Treat You Better",
        "Shawn Mendes",
        187973,
        "https://p.scdn.co/mp3-preview/964acb3eecee3568fb10baf97d094b34887fb292"
      ],
      [
        "7yNf9YjeO5JXUE3JEBgnYc",
        "Babydoll",
        "Dominic Fike",
        97960,
        "https://p.scdn.co/mp3-preview/bf5ab98492256120bd9c48658e9c899c8692f77f"
      ],
      [
        "0QPdjsMOUhwouq1NS3HwfQ",
        "Coming Up Roses",
        "Harry Styles",
        248866,
        "https://p.scdn.co/mp3-preview/03a64c71a3d7477335cd39a069e0e175e65798b6"
      ],
      [
        "003vvx7Niy0yvhvHt4a68B",
        "Mr. Brightside",
        "The Killers",
        222973,
        "https://p.scdn.co/mp3-preview/848b1bd5544e82f62f9cfcec65362d0f5369781f"
      ],
      [
        "70LcF31zb1H0PyJoS1Sx1r",
        "Creep",
        "Radiohead",
        238640,
        "https://p.scdn.co/mp3-preview/f3d864283774529a2378100c912bfacb614db751"
      ],
      [
        "7CyPwkp0oE8Ro9Dd5CUDjW",
        "One Of The Girls (with JENNIE, Lily Rose Depp)",
        "The Weeknd, JENNIE, Lily-Rose Depp",
        244684,
        "https://p.scdn.co/mp3-preview/e5bb7776aff44435b938eb084b2eca23e6c7f5ed"
      ],
      [
        "3iy2QuCtCzpWnR6tia39AB",
        "hate that i made you love me",
        "Ariana Grande",
        197949,
        "https://p.scdn.co/mp3-preview/c935ee200aa75c855a349afff4f4852b2e755ec7"
      ],
      [
        "0tW2gwaRzFQQrgr2UCO56G",
        "Alfaaz",
        "Hamza Malik, Zain Zohaib",
        184373,
        "https://p.scdn.co/mp3-preview/f14e8a7030c3e3dfb7057d0858823be30ef1c43c"
      ],
      [
        "2RkZ5LkEzeHGRsmDqKwmaJ",
        "Ordinary",
        "Alex Warren",
        186964,
        "https://p.scdn.co/mp3-preview/023ecc53465fc16782a581cbdc2e9d738cde1453"
      ],
      [
        "1JSTJqkT5qHq8MDJnJbRE1",
        "Every Breath You Take",
        "The Police",
        253920,
        "https://p.scdn.co/mp3-preview/92d7997134bb18b99eb5fdc65926e4ef613f9781"
      ],
      [
        "5Ohxk2dO5COHF1krpoPigN",
        "Sign of the Times",
        "Harry Styles",
        340706,
        "https://p.scdn.co/mp3-preview/3f677086b8a90e1b9affde439d2ba55c77044799"
      ],
      [
        "6dOtVTDdiauQNBQEDOtlAB",
        "BIRDS OF A FEATHER",
        "Billie Eilish",
        210373,
        "https://p.scdn.co/mp3-preview/2899f0275fc029d456d924a60ae6f747bda1ed80"
      ],
      [
        "3AJwUDP919kvQ9QcozQPxg",
        "Yellow",
        "Coldplay",
        266773,
        "https://p.scdn.co/mp3-preview/c0d9119dc69cae75baf6463e21e43f433fdf5ff4"
      ],
      [
        "2XCT6boK7AFba6av4NOIj7",
        "Pós - Ao Vivo",
        "Felipe e Rodrigo",
        175577,
        "https://p.scdn.co/mp3-preview/0978b36af90d07818d6e86738a78ba193825ec93"
      ],
      [
        "6HU7h9RYOaPRFeh0R3UeAr",
        "deja vu",
        "Olivia Rodrigo",
        215506,
        "https://p.scdn.co/mp3-preview/3882d764b154e61eade78125e885337ad9d85ae7"
      ],
      [
        "5yJaXWIErrrsjQ3J0eR5aK",
        "The Night We Met",
        "Lord Huron",
        208226,
        "https://p.scdn.co/mp3-preview/52aeda9a6b79dcc376ea590391478a4f4c034244"
      ],
      [
        "2lpygKqzPFtItQ4ss3cgfb",
        "Cinderella (feat. Ty Dolla $ign)",
        "Mac Miller, Ty Dolla $ign",
        480186,
        "https://p.scdn.co/mp3-preview/04815fdb32f409e135fbdbcaf8ddb70858a8a7f2"
      ],
      [
        "5qqabIl2vWzo9ApSC317sa",
        "Wonderwall - Remastered",
        "Oasis",
        258773,
        "https://p.scdn.co/mp3-preview/20284474537394c92c98e543b21efe174ff2599d"
      ],
      [
        "0COqiPhxzoWICwFCS4eZcp",
        "Bring Me To Life",
        "Evanescence",
        235893,
        "https://p.scdn.co/mp3-preview/d318a788a3a6a1ecb8cd0f1c924cef18832ff8d2"
      ],
      [
        "0BxE4FqsDD1Ot4YuBXwAPp",
        "505",
        "Arctic Monkeys",
        253586,
        "https://p.scdn.co/mp3-preview/24ad19af2d5feeeb0048bff59b4096960b415848"
      ]
    ]
  },
  "37i9dQZF1DX4WYpdgoIcn6": {
    "title": "Chill Hits",
    "coverUrl": "https://image-cdn-ak.spotifycdn.com/image/ab67706f000000010408713c731caaf1f800615a",
    "rows": [
      [
        "6dOtVTDdiauQNBQEDOtlAB",
        "BIRDS OF A FEATHER",
        "Billie Eilish",
        210373,
        "https://p.scdn.co/mp3-preview/2899f0275fc029d456d924a60ae6f747bda1ed80"
      ],
      [
        "5XeFesFbtLpXzIVDNQP22n",
        "I Wanna Be Yours",
        "Arctic Monkeys",
        183956,
        "https://p.scdn.co/mp3-preview/07de30bde8363d9ff78b72339245c151f67af451"
      ],
      [
        "21IYMdzTrzSe191Cy5eMap",
        "Sailor Song",
        "Gigi Perez",
        211978,
        "https://p.scdn.co/mp3-preview/2b82b0fdedc4069da92d96f83dcab0d6fcbaf08a"
      ],
      [
        "5y2ijHECwFYWqcAHKTZgzD",
        "Risk It All",
        "Bruno Mars",
        204068,
        "https://p.scdn.co/mp3-preview/2467ff71a7508c57a62112ee5beb996bd6b9e957"
      ],
      [
        "5CZ40GBx1sQ9agT82CLQCT",
        "traitor",
        "Olivia Rodrigo",
        229226,
        "https://p.scdn.co/mp3-preview/a4d56d0c958bd27dec4cddefe6ba87036136c9f0"
      ],
      [
        "51rfRCiUSvxXlCSCfIztBy",
        "I Love You, I'm Sorry",
        "Gracie Abrams",
        157146,
        "https://p.scdn.co/mp3-preview/e769aa637d6edb1bc8ce037a4ed830e9dd54a2d5"
      ],
      [
        "2TktkzfozZifbQhXjT6I33",
        "Evergreen (You Didn’t Deserve Me At All)",
        "Omar Apollo",
        216680,
        "https://p.scdn.co/mp3-preview/8d2de014862efeeb6c16190f6ab915138183959a"
      ],
      [
        "6qqrTXSdwiJaq8SO0X2lSe",
        "Ordinary",
        "Alex Warren",
        186964,
        "https://p.scdn.co/mp3-preview/b9c15f51650b7b58e9ef7f7eae211af32f6199fb"
      ],
      [
        "4iZ4pt7kvcaH6Yo8UoZ4s2",
        "Snooze",
        "SZA",
        201800,
        "https://p.scdn.co/mp3-preview/501f382ab046e43df87e7f9e43a271909bc6c4d1"
      ],
      [
        "5BZsQlgw21vDOAjoqkNgKb",
        "DAISIES",
        "Justin Bieber",
        176453,
        "https://p.scdn.co/mp3-preview/d990a355be1d84adc0882bda733862fba7767e70"
      ],
      [
        "2gYTC8DsplN3RNdpdBcCOQ",
        "Die On This Hill",
        "SIENNA SPIRO",
        217008,
        "https://p.scdn.co/mp3-preview/611d1aeb18e67857f012e3edfb8520c176db08d8"
      ],
      [
        "5IMpnpD0tQVcqWlVIgtAtV",
        "iloveitiloveitiloveit",
        "Bella Kay",
        183237,
        "https://p.scdn.co/mp3-preview/bcb1c4999d947ff0541bc11b164d91069fad1669"
      ],
      [
        "45J4avUb9Ni0bnETYaYFVJ",
        "luther (with sza)",
        "Kendrick Lamar, SZA",
        177598,
        "https://p.scdn.co/mp3-preview/c6d666859a2d93c82baf4b0e52c79d4481a6ac6b"
      ],
      [
        "3vkCueOmm7xQDoJ17W1Pm3",
        "My Love Mine All Mine",
        "Mitski",
        137773,
        "https://p.scdn.co/mp3-preview/2f90c9a6a2b6e38554d3bc3cf7512c2c70ac67b9"
      ],
      [
        "5ViLKrbyL3HD6wsq3AB9eI",
        "WHITE KEYS",
        "Dominic Fike",
        144101,
        "https://p.scdn.co/mp3-preview/d7c4e1e802b1d1d97e4475a52d38dd060b300410"
      ],
      [
        "7BRD7x5pt8Lqa1eGYC4dzj",
        "CHIHIRO",
        "Billie Eilish",
        303440,
        "https://p.scdn.co/mp3-preview/2b57d233ddb7137924c7a198741b97e8698023ae"
      ],
      [
        "4KULAymBBJcPRpk1yO4dOG",
        "I Remember Everything (feat. Kacey Musgraves)",
        "Zach Bryan, Kacey Musgraves",
        227195,
        "https://p.scdn.co/mp3-preview/8a713c9a2966d17cf6055bd9f8cbfb3f688f65ff"
      ],
      [
        "6GGtHZgBycCgGBUhZo81xe",
        "Say Yes To Heaven",
        "Lana Del Rey",
        209156,
        "https://p.scdn.co/mp3-preview/ebc7b240dcbd586c553da04940c7f5c5112be917"
      ],
      [
        "3hUxzQpSfdDqwM3ZTFQY0K",
        "august",
        "Taylor Swift",
        261922,
        "https://p.scdn.co/mp3-preview/8e82ad5f6e681af7f3b261417e4187d345a9530c"
      ],
      [
        "5Y35SjAfXjjG0sFQ3KOxmm",
        "Nobody Gets Me",
        "SZA",
        180853,
        "https://p.scdn.co/mp3-preview/e67844972bf49fce6877e2535c7b8cda73338d69"
      ],
      [
        "4xqrdfXkTW4T0RauPLv3WA",
        "Heather",
        "Conan Gray",
        198040,
        "https://p.scdn.co/mp3-preview/fad78f3a87166c1fdbaa081ef65bd44ba57c04b2"
      ],
      [
        "6wf7Yu7cxBSPrRlWeSeK0Q",
        "What Was I Made For? [From The Motion Picture \"Barbie\"]",
        "Billie Eilish",
        222369,
        "https://p.scdn.co/mp3-preview/e58c595e821ffdbd514afa7c8baa20c4bdf74a4a"
      ],
      [
        "29iva9idM6rFCPUlu7Rhxl",
        "YUKON",
        "Justin Bieber",
        163866,
        "https://p.scdn.co/mp3-preview/8938c293c0d99ac8c237e418257b5a4fd2c1f63c"
      ],
      [
        "59nOXPmaKlBfGMDeOVGrIK",
        "WAIT FOR U (feat. Drake & Tems)",
        "Future, Drake, Tems",
        189893,
        "https://p.scdn.co/mp3-preview/e239501f3ace06a764bec4aa0c21e3eb2efb9e59"
      ],
      [
        "5aIVCx5tnk0ntmdiinnYvw",
        "Water",
        "Tyla",
        200255,
        "https://p.scdn.co/mp3-preview/92479d43666b31ca72b7e2a4fad74568f98ee41e"
      ],
      [
        "6uvh0In7u1Xn4HgxOfAn8O",
        "Matilda",
        "Harry Styles",
        245964,
        "https://p.scdn.co/mp3-preview/02a2696418c9fb61a79c61b3b678b13308dafa30"
      ],
      [
        "0k4d5YPDr1r7FX77VdqWez",
        "You Right",
        "Doja Cat, The Weeknd",
        186173,
        "https://p.scdn.co/mp3-preview/8500480ecf1275b5dfc0f0245fc6702315e2369a"
      ],
      [
        "4iJyoBOLtHqaGxP12qzhQI",
        "Peaches (feat. Daniel Caesar & Giveon)",
        "Justin Bieber, Daniel Caesar, GIVĒON",
        198081,
        "https://p.scdn.co/mp3-preview/cc4a3aa7b548792f4f37f4501303010985442876"
      ],
      [
        "2L9N0zZnd37dwF0clgxMGI",
        "ceilings",
        "Lizzy McAlpine",
        182887,
        "https://p.scdn.co/mp3-preview/580782ffb17d468fe5d000bdf86cc07926ff9a5a"
      ],
      [
        "4HBZA5flZLE435QTztThqH",
        "Stuck with U (with Justin Bieber)",
        "Ariana Grande, Justin Bieber",
        228482,
        "https://p.scdn.co/mp3-preview/be00e21551094a08c0227c84b8d9c26047a329a4"
      ],
      [
        "4pvb0WLRcMtbPGmtejJJ6y",
        "exile (feat. Bon Iver)",
        "Taylor Swift, Bon Iver",
        285634,
        "https://p.scdn.co/mp3-preview/603128d22fc82b4c7f2592a6150c3c81e0fcd867"
      ],
      [
        "2Xr1dTzJee307rmrkt8c0g",
        "love nwantiti (ah ah ah)",
        "CKay",
        145800,
        "https://p.scdn.co/mp3-preview/66fcd4a3341836530e964de7f24d9198610f537b"
      ],
      [
        "2prqm9sPLj10B4Wg0wE5x9",
        "BLUE",
        "Billie Eilish",
        343120,
        "https://p.scdn.co/mp3-preview/966f03f6fb9e8c7d15014b2cb25a7280112098b6"
      ],
      [
        "0qvzXomUDJVaUboy2wMfiS",
        "This Town",
        "Niall Horan",
        232852,
        "https://p.scdn.co/mp3-preview/1a8ffe515ce14fe37c044734faf4b4a67454d1f9"
      ],
      [
        "1ZMiCix7XSAbfAJlEZWMCp",
        "Falling",
        "Harry Styles",
        240139,
        "https://p.scdn.co/mp3-preview/8b35871075e3a3e3c9962b4058e9159f58147e8a"
      ],
      [
        "0bxPRWprUVpQK0UFcddkrA",
        "Folded",
        "Kehlani",
        238120,
        "https://p.scdn.co/mp3-preview/ab4f2d9148de78f0c83779582a18918bd1acf1f6"
      ],
      [
        "2mWfVxEo4xZYDaz0v7hYrN",
        "Juna",
        "Clairo",
        195109,
        "https://p.scdn.co/mp3-preview/e0cacf9faae5ba4d910170a4905549bb26adf860"
      ],
      [
        "04sN26COy28wTXYj3dMoiZ",
        "Bored",
        "Billie Eilish",
        180933,
        "https://p.scdn.co/mp3-preview/63477f8d678e215c7c77f3412f6ee79e40365d97"
      ],
      [
        "3OHfY25tqY28d16oZczHc8",
        "Kill Bill",
        "SZA",
        153946,
        "https://p.scdn.co/mp3-preview/9a6461e572b562f5c36a7cb188cfde85f9c03999"
      ],
      [
        "3Nl5OkkmS5DaBZvuYofpAt",
        "the grudge",
        "Olivia Rodrigo",
        189386,
        "https://p.scdn.co/mp3-preview/23a455d2c3c246c2cc9aacabbbaa10d1597ce9bd"
      ],
      [
        "0gplL1WMoJ6iYaPgMCL0gX",
        "Easy On Me",
        "Adele",
        224694,
        "https://p.scdn.co/mp3-preview/b881f9648ce2d936f165ad1103a77c81cdd76bfd"
      ],
      [
        "1Y3LN4zO1Edc2EluIoSPJN",
        "Until I Found You (with Em Beihold) - Em Beihold Version",
        "Stephen Sanchez, Em Beihold",
        176440,
        "https://p.scdn.co/mp3-preview/b3a1f2337811888fd2264a908987a60d4ad01774"
      ],
      [
        "55Am8neGJkdj2ADaM3aw5H",
        "Train Wreck",
        "James Arthur",
        208864,
        "https://p.scdn.co/mp3-preview/4d9b6b6f19644d2631e3fcf6f1c21da1e00800ff"
      ],
      [
        "7sq2z9oX2S0CvgTqCZ0ko4",
        "Strange",
        "Celeste",
        255986,
        "https://p.scdn.co/mp3-preview/a9f8d4785b1d4626fadf7238e93eb4f5d0e3acfc"
      ],
      [
        "17cia5k4BpGVlyEfqrFH50",
        "Can’t Catch Me Now - from The Hunger Games: The Ballad of Songbirds & Snakes",
        "Olivia Rodrigo",
        205483,
        "https://p.scdn.co/mp3-preview/796e06194f03b57d3e8109c3dcc2383acb53c6fc"
      ],
      [
        "7l97ElWmIdVHWUaOeeU5ZC",
        "that way",
        "Tate McRae",
        175023,
        "https://p.scdn.co/mp3-preview/526f49e1e89565bf1e169d238d2b97603cf5da13"
      ],
      [
        "5PJH1U5Iie893v48Fl9yaC",
        "Cool About It",
        "boygenius, Julien Baker, Phoebe Bridgers, Lucy Dacus",
        180000,
        "https://p.scdn.co/mp3-preview/924999a38a099d79ff32c332db97a2b911b0983e"
      ],
      [
        "0ClPIeT6MSgfSgQ9ZrJbAq",
        "Cheating on You",
        "Charlie Puth",
        196606,
        "https://p.scdn.co/mp3-preview/852906cd3fa2047471a978a7347a0e743fe3908a"
      ],
      [
        "4IhTXiZLKATmwhMZIb1GQN",
        "Lights Are On",
        "Tom Rosenthal",
        193749,
        "https://p.scdn.co/mp3-preview/2ced5157704c18b8c48c91479fe50cfe1a62e5a3"
      ],
      [
        "1ei3hzQmrgealgRKFxIcWn",
        "In The Stars",
        "Benson Boone",
        216410,
        "https://p.scdn.co/mp3-preview/2f27ccafe3b93a420717683cdc7d42f9b2e28266"
      ]
    ]
  }
};

export function getBuiltInSpotifyPlaylist(playlistId: string): {
  playlistId: string;
  title: string;
  coverUrl: string | null;
  tracks: KaraokeTrackInfo[];
} {
  const pid = COMPACT_PLAYLISTS[playlistId] ? playlistId : '37i9dQZEVXbLdGSmz6xilI';
  const entry = COMPACT_PLAYLISTS[pid];
  return {
    playlistId: pid,
    title: entry.title,
    coverUrl: entry.coverUrl ?? null,
    tracks: entry.rows.map(([trackId, title, artist, durationMs, previewUrl, youtubeIds]) => ({
      trackId,
      uri: `spotify:track:${trackId}`,
      title,
      artist,
      durationMs,
      previewUrl,
      spotifyUrl: `https://open.spotify.com/track/${trackId}`,
      coverUrl: entry.coverUrl,
      youtubeIds,
    })),
  };
}
