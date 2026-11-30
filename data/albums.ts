import type { Localized } from "@/i18n/config";

export type Track = {
  /** YouTube video ID of the released track. */
  id: string;
  title: string;
  /** Full length of the released track, not the preview. */
  duration: string;
};

export type Character = {
  name: Localized;
  /** One line shown under the name in the gallery. */
  line: Localized;
  story: Localized;
  world: Localized;
  /** Song title, as released. */
  song: string;
};

export type Album = {
  slug: string;
  /** As released, so it's the same in every language. */
  title: string;
  genre?: Localized;
  cover: string;
  /** 4:5 character artwork. Currently cropped from the cover. */
  portrait: string;
  /** Leave out to show placeholder text. */
  character?: Character;
  /** YouTube Music playlist ID, used for the "Stream album" link. */
  playlistId: string;
  tracks: Track[];
};

export function streamUrl(album: Album) {
  return `https://music.youtube.com/playlist?list=${album.playlistId}`;
}

/** Same order as the YouTube channel. */
export const albums: Album[] = [
  {
    "slug": "beyond-the-stars-endless-love",
    "title": "Beyond the Stars – Endless Love",
    "genre": { "en": "Orchestral Romantic Space Pop", "zh-Hant": "管弦浪漫太空流行" },
    "cover": "/covers/beyond-the-stars-endless-love.jpg",
    "portrait": "/portraits/beyond-the-stars-endless-love.jpg",
    "playlistId": "OLAK5uy_kzxEKFPQ0-TaP01tPGFbnqSqccMzaPbFY",
    "tracks": [
      {
        "id": "140x53dsHdc",
        "title": "A Signal in the Starlight",
        "duration": "5:28"
      },
      {
        "id": "05tvdlXDywc",
        "title": "Constellations in Your Eyes",
        "duration": "5:13"
      },
      {
        "id": "QB8sggz9h3E",
        "title": "One Sky, Two Heartbeats",
        "duration": "5:35"
      },
      {
        "id": "444VuRFTBqM",
        "title": "When I Left the Earth",
        "duration": "5:18"
      },
      {
        "id": "EAlRqGdkWpI",
        "title": "Your Voice Across the Void",
        "duration": "5:28"
      },
      {
        "id": "Jjh3wa6oQok",
        "title": "I Carry Your Horizon",
        "duration": "6:03"
      },
      {
        "id": "2gu10N802YA",
        "title": "Through the Silence of Stars",
        "duration": "5:28"
      },
      {
        "id": "GaU1idTtrBc",
        "title": "No Distance Can Undo Us",
        "duration": "5:37"
      },
      {
        "id": "4kubvKA-DzA",
        "title": "A Light That Never Fades",
        "duration": "5:23"
      },
      {
        "id": "tCwITEHBoSU",
        "title": "Until Our Orbits Meet",
        "duration": "5:19"
      },
      {
        "id": "ltLNZZwjWck",
        "title": "Endless Love",
        "duration": "5:58"
      },
      {
        "id": "BBJcDFRRRXY",
        "title": "Where the Stars Become Home",
        "duration": "5:14"
      }
    ]
  },
  {
    "slug": "eternal-love-beyond-time-and-fate",
    "title": "Eternal Love – Beyond Time and Fate",
    "genre": { "en": "Celtic Fantasy Ballad", "zh-Hant": "凱爾特奇幻抒情" },
    "cover": "/covers/eternal-love-beyond-time-and-fate.jpg",
    "portrait": "/portraits/eternal-love-beyond-time-and-fate.jpg",
    "playlistId": "OLAK5uy_mgUpDz466uxlwHoX_z_-2qx6BotN_RM68",
    "tracks": [
      {
        "id": "Wwuc8ay3f-c",
        "title": "Where Our Souls First Met",
        "duration": "5:05"
      },
      {
        "id": "pLYGbbP3E6I",
        "title": "A Thousand Stars Remember",
        "duration": "5:17"
      },
      {
        "id": "wcKRxPfbDkY",
        "title": "The Promise Beneath the Moon",
        "duration": "5:52"
      },
      {
        "id": "aMi062YR0E0",
        "title": "The Day the Seasons Stood Still",
        "duration": "5:28"
      },
      {
        "id": "you7CVIgGGQ",
        "title": "Across the Silent Years",
        "duration": "5:18"
      },
      {
        "id": "VlEffue4Ae8",
        "title": "I Still Hear Your Name",
        "duration": "5:59"
      },
      {
        "id": "l6c0tSXO2rs",
        "title": "If Time Could Break Apart",
        "duration": "5:38"
      },
      {
        "id": "nsENRxvz87E",
        "title": "Through a Thousand Lifetimes",
        "duration": "6:00"
      },
      {
        "id": "O1wnqWYpYS8",
        "title": "No Fate Can Take You From Me",
        "duration": "5:07"
      },
      {
        "id": "l015wFiAeUM",
        "title": "When Our Stars Align Again",
        "duration": "6:05"
      },
      {
        "id": "kinXcAhVH50",
        "title": "You Are My Forever Home",
        "duration": "5:38"
      },
      {
        "id": "HZXqSahSYS8",
        "title": "Love Beyond the Last Sunrise",
        "duration": "5:48"
      }
    ]
  },
  {
    "slug": "the-summer-i-chose-the-sky",
    "title": "The Summer I Chose the Sky",
    "genre": { "en": "Pop & R&B Ballads", "zh-Hant": "流行與 R&B 抒情" },
    "cover": "/covers/the-summer-i-chose-the-sky.jpg",
    "portrait": "/portraits/the-summer-i-chose-the-sky.jpg",
    "playlistId": "OLAK5uy_m-BlocADWzpiEyQO01aVH3Qg_a9YlTsDw",
    "tracks": [
      {
        "id": "QgUSEoLM5Ko",
        "title": "Longer Days Ahead",
        "duration": "3:33"
      },
      {
        "id": "5nl74WeoEWo",
        "title": "Glass Towers in July",
        "duration": "3:18"
      },
      {
        "id": "FUUr_HavyvU",
        "title": "Salt on Your Shoulder",
        "duration": "4:03"
      },
      {
        "id": "rd7RCcdpxos",
        "title": "The Day We Missed the Ferry",
        "duration": "3:00"
      },
      {
        "id": "hejxyg0HwTw",
        "title": "My Father's Old Camera",
        "duration": "4:01"
      },
      {
        "id": "3XBRewRmHfM",
        "title": "Passport Full of Sunlight",
        "duration": "3:33"
      },
      {
        "id": "9qh8F-wC8C4",
        "title": "The Room Where I Said Yes",
        "duration": "3:47"
      },
      {
        "id": "GH9UzqOWKM8",
        "title": "Call Me After Midnight",
        "duration": "3:12"
      },
      {
        "id": "-T7spuMIkzc",
        "title": "Too Bright to Sleep",
        "duration": "3:33"
      },
      {
        "id": "Guacw5oButA",
        "title": "Fireworks Don't Stay",
        "duration": "4:23"
      },
      {
        "id": "NT1ORjW8bdw",
        "title": "Learning My Own Temperature",
        "duration": "3:49"
      },
      {
        "id": "QHmYJkGMR4k",
        "title": "The Summer I Chose the Sky",
        "duration": "4:28"
      }
    ]
  },
  {
    "slug": "when-spring-learns-my-name",
    "title": "When Spring Learns My Name",
    "genre": { "en": "Pop & R&B Ballads", "zh-Hant": "流行與 R&B 抒情" },
    "cover": "/covers/when-spring-learns-my-name.jpg",
    "portrait": "/portraits/when-spring-learns-my-name.jpg",
    "playlistId": "OLAK5uy_nkP3KJQa_kv1Enosep5vQcTkwLeYNM1ts",
    "tracks": [
      {
        "id": "MMPOWVDRyj4",
        "title": "First Light Through the Rain",
        "duration": "3:55"
      },
      {
        "id": "V7n8F4dnTGo",
        "title": "Blooming on a Monday",
        "duration": "3:02"
      },
      {
        "id": "PhP4Se0Hem0",
        "title": "Cherry Wind Between Us",
        "duration": "4:55"
      },
      {
        "id": "h87XVYxrrdw",
        "title": "Windows Open Again",
        "duration": "4:19"
      },
      {
        "id": "FIc-MhCPj2Y",
        "title": "Train to the Green Coast",
        "duration": "4:35"
      },
      {
        "id": "kxCoFmM17LQ",
        "title": "My Mother in the Morning Light",
        "duration": "4:54"
      },
      {
        "id": "ncmkedf24A8",
        "title": "We Laughed in April Rain",
        "duration": "4:28"
      },
      {
        "id": "tcIEueBsoyA",
        "title": "Overtime with Flowers",
        "duration": "4:28"
      },
      {
        "id": "c_zWKL1dLjc",
        "title": "Postcards to My Future",
        "duration": "3:35"
      },
      {
        "id": "FJboP6DY6UE",
        "title": "Almost Said Forever",
        "duration": "4:24"
      },
      {
        "id": "XqkdOLMrasE",
        "title": "Room for a Bigger Sky",
        "duration": "4:22"
      },
      {
        "id": "SVtFXAm93IY",
        "title": "When Spring Learns My Name",
        "duration": "4:26"
      }
    ]
  },
  {
    "slug": "starstream-queens-2",
    "title": "Starstream Queens 2",
    "genre": { "en": "High Energy Space Rock", "zh-Hant": "高能量太空搖滾" },
    "cover": "/covers/starstream-queens-2.jpg",
    "portrait": "/portraits/starstream-queens-2.jpg",
    "playlistId": "OLAK5uy_k5dmS1SdxNSqMqa2r9_DsAfJKJ-mAecwU",
    "tracks": [
      {
        "id": "MRiTQlE6-BA",
        "title": "Across the Neon Eventide",
        "duration": "5:39"
      },
      {
        "id": "BwDcEENqGuM",
        "title": "Hypernova Heartbeat",
        "duration": "4:58"
      },
      {
        "id": "gvmvE1cYOdg",
        "title": "Into the Blue Singularity",
        "duration": "5:28"
      },
      {
        "id": "HlD4GxPCfQc",
        "title": "Crystal Moon Velocity",
        "duration": "5:03"
      },
      {
        "id": "2LNXi2EdVQ0",
        "title": "Silver Comet Run",
        "duration": "5:52"
      },
      {
        "id": "vMT3C6B9NKc",
        "title": "Lights Beyond Orion",
        "duration": "5:08"
      },
      {
        "id": "ONZCxx9x8q4",
        "title": "Gravity Garden",
        "duration": "5:10"
      },
      {
        "id": "DEpGA_tNQVA",
        "title": "Thunder in the Voidline",
        "duration": "5:08"
      },
      {
        "id": "eMorY2Eokjg",
        "title": "Celestial Fire Escape",
        "duration": "5:28"
      },
      {
        "id": "ppQlrxx7bWs",
        "title": "Starlit Engine Prayer",
        "duration": "5:35"
      },
      {
        "id": "bndxAACnRd0",
        "title": "Aurora Crown Rising",
        "duration": "5:18"
      },
      {
        "id": "RlTrKs8mCXA",
        "title": "Last Sunrise Beyond Earth",
        "duration": "4:58"
      }
    ]
  },
  {
    "slug": "nightlife-love-songs",
    "title": "Nightlife Love Songs",
    "genre": { "en": "Sensual Deep House", "zh-Hant": "性感 Deep House" },
    "cover": "/covers/nightlife-love-songs.jpg",
    "portrait": "/portraits/nightlife-love-songs.jpg",
    "playlistId": "OLAK5uy_k5MEnT_5Y1BoIE5yfUZ9cxGI5sdw_eIDU",
    "tracks": [
      {
        "id": "8SbH8J7fiJs",
        "title": "Last Drink Before You",
        "duration": "4:25"
      },
      {
        "id": "StayCyl9g04",
        "title": "Neon Table for Two",
        "duration": "4:20"
      },
      {
        "id": "ZQSrDsQJ9Do",
        "title": "Dance Floor Confession",
        "duration": "4:33"
      },
      {
        "id": "iAz-aUGHquo",
        "title": "Your Jacket After Midnight",
        "duration": "4:35"
      },
      {
        "id": "YDmEsks-QJs",
        "title": "Kiss Me by the Taxi Line",
        "duration": "4:17"
      },
      {
        "id": "QqGjRWHqlGY",
        "title": "Velvet Rope Hearts",
        "duration": "4:17"
      },
      {
        "id": "QDl8rdm0LQU",
        "title": "Purple Hour Afterparty",
        "duration": "4:33"
      },
      {
        "id": "JrW9fhcGlAo",
        "title": "Bartender Knows Your Name",
        "duration": "4:26"
      },
      {
        "id": "GG9QE9GUZzE",
        "title": "Meet Me Under the Exit Sign",
        "duration": "4:15"
      },
      {
        "id": "oVUdhjuia-8",
        "title": "Champagne in Your Smile",
        "duration": "4:27"
      },
      {
        "id": "KZpu8kTO5jU",
        "title": "Slow Dance in a Loud Room",
        "duration": "4:36"
      },
      {
        "id": "LeAvLeiDLCA",
        "title": "Take Me Home Through Neon",
        "duration": "4:29"
      }
    ]
  },
  {
    "slug": "urban-queens",
    "title": "Urban Queens",
    "genre": { "en": "Hip-Hop & R&B", "zh-Hant": "嘻哈與 R&B" },
    "cover": "/covers/urban-queens.jpg",
    "portrait": "/portraits/urban-queens.jpg",
    "playlistId": "OLAK5uy_kkxnjWVS0beZ06GNHtFb7V1LZB7ZBgqxA",
    "tracks": [
      {
        "id": "ikDKMiV2FOI",
        "title": "She Owns the Skyline",
        "duration": "5:46"
      },
      {
        "id": "w9ehuPa4PBc",
        "title": "White Coat Dreams",
        "duration": "3:42"
      },
      {
        "id": "j9FQ3y5nb5s",
        "title": "Court of My Own",
        "duration": "3:38"
      },
      {
        "id": "-l2ZqnA9vHA",
        "title": "Beyond the Numbers",
        "duration": "3:12"
      },
      {
        "id": "NapOQ7Y0jDk",
        "title": "Midnight Newsroom",
        "duration": "3:43"
      },
      {
        "id": "-HOF7j_sIfk",
        "title": "Code Like a Queen",
        "duration": "3:28"
      },
      {
        "id": "vDGWPwTPwCw",
        "title": "Blueprint Heart",
        "duration": "3:30"
      },
      {
        "id": "kbE1Yih1eC8",
        "title": "Higher Than Gravity",
        "duration": "4:03"
      },
      {
        "id": "RP0cJzJaVT8",
        "title": "Signature in Silk",
        "duration": "4:04"
      },
      {
        "id": "VuIdiWfyPkA",
        "title": "Blue Lights Never Sleep",
        "duration": "3:53"
      },
      {
        "id": "b-vTzxIdP_M",
        "title": "Every Frame Remembers",
        "duration": "4:05"
      },
      {
        "id": "gAE50tgtSkg",
        "title": "When My Voice Finds the Sky",
        "duration": "4:52"
      }
    ]
  },
  {
    "slug": "starstream-queens",
    "title": "Starstream Queens",
    "genre": { "en": "High Energy Space Rock", "zh-Hant": "高能量太空搖滾" },
    "cover": "/covers/starstream-queens.jpg",
    "portrait": "/portraits/starstream-queens.jpg",
    "playlistId": "OLAK5uy_kH7WbCa7f9_4y5nQ8FP7yKGG3ZNaioLTI",
    "tracks": [
      {
        "id": "tScH9sJccDI",
        "title": "Through the Starstream Gate",
        "duration": "4:57"
      },
      {
        "id": "0ViEHZ2d0y4",
        "title": "Through the Silver Starstream",
        "duration": "5:08"
      },
      {
        "id": "2m7dB5-oaM8",
        "title": "Blue Fire Horizon",
        "duration": "5:10"
      },
      {
        "id": "h9FfyYRcFYs",
        "title": "Wings of the Starline",
        "duration": "4:49"
      },
      {
        "id": "3MIP9N-E_Bs",
        "title": "Neon Orbit Run",
        "duration": "5:04"
      },
      {
        "id": "KjcVfJG8V8k",
        "title": "Beyond the Gravity Flame",
        "duration": "5:09"
      },
      {
        "id": "r9r8Pc6jCG4",
        "title": "Ride the Cosmic Gate",
        "duration": "5:08"
      },
      {
        "id": "1-pDSKBfZ6U",
        "title": "Aurora in the Void",
        "duration": "5:03"
      },
      {
        "id": "JrogcJAcKkk",
        "title": "Echoes of the Hyperlight",
        "duration": "5:03"
      },
      {
        "id": "82kNuO9wBtY",
        "title": "Silver Waves Ahead",
        "duration": "4:52"
      },
      {
        "id": "cviotjgNye4",
        "title": "Break the Final Nebula",
        "duration": "5:10"
      },
      {
        "id": "g-7Diu_X3Xs",
        "title": "Queen of the Open Cosmos",
        "duration": "5:10"
      },
      {
        "id": "1d1baW8mIII",
        "title": "Home Beyond the Starlanes",
        "duration": "5:19"
      }
    ]
  },
  {
    "slug": "modern-realistic-love-stories",
    "title": "Modern Realistic Love Stories",
    "genre": { "en": "Sensual Deep House", "zh-Hant": "性感 Deep House" },
    "cover": "/covers/modern-realistic-love-stories.jpg",
    "portrait": "/portraits/modern-realistic-love-stories.jpg",
    "playlistId": "OLAK5uy_k_r1J6YjGuAkociGLlusnVeccgZgnnYzU",
    "tracks": [
      {
        "id": "bSBWpHanekY",
        "title": "Seen at 2AM",
        "duration": "4:38"
      },
      {
        "id": "V8eIrMJNS-I",
        "title": "Coffee Before Goodbye",
        "duration": "4:18"
      },
      {
        "id": "DFdj4CrX89Y",
        "title": "Your Hoodie in My Room",
        "duration": "4:10"
      },
      {
        "id": "A4C3Mh5WxN0",
        "title": "Rain on the Uber Window",
        "duration": "4:29"
      },
      {
        "id": "TA9rKEAyhkY",
        "title": "We Never Posted Us",
        "duration": "4:15"
      },
      {
        "id": "5nSGuH52VYk",
        "title": "Backseat of a Blue Sedan",
        "duration": "4:07"
      },
      {
        "id": "qG8Pvv33ZvI",
        "title": "Typing... Then Nothing",
        "duration": "4:55"
      },
      {
        "id": "YhOeujuIy60",
        "title": "Sunday at Your Place",
        "duration": "4:05"
      },
      {
        "id": "ExDSkv1PbAo",
        "title": "Ghosting on Main Street",
        "duration": "4:19"
      },
      {
        "id": "D1V8ZgzKa5M",
        "title": "You Called Me on Red Lights",
        "duration": "4:27"
      },
      {
        "id": "a5scMM6_pYo",
        "title": "Half My Closet at Your Apartment",
        "duration": "4:15"
      },
      {
        "id": "o0c9VQiuPFE",
        "title": "Still Learning Your Silence",
        "duration": "4:32"
      }
    ]
  },
  {
    "slug": "no-gravity-love",
    "title": "No Gravity Love",
    "cover": "/covers/no-gravity-love.jpg",
    "portrait": "/portraits/no-gravity-love.jpg",
    "playlistId": "OLAK5uy_nCL53bqnZVqpvSoDeKLFiG5lZwLyz785Q",
    "tracks": [
      {
        "id": "yxvpmI_CV7w",
        "title": "No Gravity Love",
        "duration": "4:13"
      },
      {
        "id": "tA2kWXqLQXQ",
        "title": "August Lights",
        "duration": "5:18"
      },
      {
        "id": "qkGL-olwUBk",
        "title": "My Cosmos",
        "duration": "6:14"
      },
      {
        "id": "eNYcSXd0H-k",
        "title": "Real Love",
        "duration": "5:16"
      },
      {
        "id": "dkCl6UAqcKc",
        "title": "Choose Love",
        "duration": "4:21"
      },
      {
        "id": "_GIF87t3rcE",
        "title": "Brother",
        "duration": "3:42"
      },
      {
        "id": "U2g3_W8X4gw",
        "title": "He wants it now",
        "duration": "4:11"
      }
    ]
  }
];
