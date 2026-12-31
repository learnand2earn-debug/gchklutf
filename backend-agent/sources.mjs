// Hidden Backend Auto-Sync Agent — Master Source Registry (64 sites)
// Backend-only module: never imported by Next.js frontend routes or components.

export const WP_SOURCES = [
  {
    id: 6,
    name: "Anime Salt",
    origin: "https://animesalttv.to",
    endpoints: [{ base: "anime", kind: "anime", typeLabel: "Hindi Dubbed Anime" }],
  },
  {
    id: 10,
    name: "Rare Toons India",
    origin: "https://www.rareanimes.click",
    endpoints: [{ base: "posts", kind: "anime", typeLabel: "Hindi Dubbed Anime" }],
  },
  {
    id: 12,
    name: "ToonHub4u",
    origin: "https://toonhub4u.live",
    endpoints: [{ base: "posts", kind: "anime", typeLabel: "Hindi Dubbed Anime" }],
  },
  {
    id: 17,
    name: "SD Toons",
    origin: "https://sdtoons.com",
    endpoints: [{ base: "posts", kind: "anime", typeLabel: "Hindi Dubbed Anime" }],
  },
  {
    id: 22,
    name: "Rish Anime",
    origin: "https://rishanime.com",
    endpoints: [
      { base: "series", kind: "anime", typeLabel: "Hindi Dubbed Anime" },
      { base: "movie", kind: "movie", typeLabel: "MOVIE" },
    ],
  },
  {
    id: 29,
    name: "Anime Toon Drive",
    origin: "https://animetoondrive.online",
    endpoints: [{ base: "posts", kind: "anime", typeLabel: "Hindi Dubbed Anime" }],
  },
  {
    id: 33,
    name: "MyAnimeRoll",
    origin: "https://myanimeroll.in",
    endpoints: [{ base: "posts", kind: "anime", typeLabel: "Hindi Dubbed Anime" }],
  },
  {
    id: 34,
    name: "AnimeDrive",
    origin: "https://animedrive.in",
    endpoints: [{ base: "posts", kind: "anime", typeLabel: "Hindi Dubbed Anime" }],
  },
  {
    id: 38,
    name: "AnimeTadka",
    origin: "https://animetadka.com",
    endpoints: [
      { base: "posts", kind: "anime", typeLabel: "Hindi Dubbed Anime" },
      { base: "movie", kind: "movie", typeLabel: "MOVIE" },
    ],
  },
  {
    id: 39,
    name: "AnimeYuga",
    origin: "https://www.animeyuga.com",
    endpoints: [{ base: "posts", kind: "anime", typeLabel: "Hindi Dubbed Anime" }],
  },
  {
    id: 42,
    name: "AnimeHindiDub",
    origin: "https://animehindidub.net",
    endpoints: [
      { base: "movies", kind: "movie", typeLabel: "MOVIE" },
      { base: "series", kind: "anime", typeLabel: "Hindi Dubbed Anime" },
    ],
  },
  {
    id: 62,
    name: "Lord's Anime",
    origin: "https://www.lordsanime.com",
    endpoints: [{ base: "posts", kind: "anime", typeLabel: "Hindi Dubbed Anime" }],
  },
  {
    id: 63,
    name: "Hindi Subbed Academy",
    origin: "https://hindisubbedacademy.com",
    endpoints: [
      { base: "anime", kind: "anime", typeLabel: "Hindi Dubbed Anime" },
      { base: "posts", kind: "anime", typeLabel: "Hindi Dubbed Anime" },
    ],
  },
  {
    id: 64,
    name: "Facky Hindi Donghuas",
    origin: "https://fackyhindidonghuas.in",
    endpoints: [{ base: "posts", kind: "anime", typeLabel: "Hindi Dubbed Anime" }],
  },
];

export const CINEJOY_SOURCE = {
  id: 25,
  name: "Cinejoy",
  origin: "https://cinejoy.art",
  categories: ["anime-in-hindi", "anime-movies-in-hindi"],
  // Verified live embed templates (vidbolt.xyz 404 excluded)
  tvServers: [
    { name: "VidGold", build: (id, s, e) => `https://player.vidgold.net/embed/tv/${id}/${s}/${e}` },
    { name: "MoonFlix", build: (id, s, e) => `https://player.moonflix.website/tv/${id}/${s}/${e}` },
    { name: "VidRift", build: (id, s, e) => `https://embed.vidrift.net/embed/tv/${id}/${s}/${e}?brandColor=e50914` },
    { name: "Vidly", build: (id, s, e) => `https://vidly.pro/tv/${id}/${s}/${e}?color=e50914` },
    { name: "BingeAPI", build: (id, s, e) => `https://bingeapi.st/embed/tv/${id}/${s}/${e}` },
    { name: "PlayAPI", build: (id, s, e) => `https://playapi1.pages.dev/embed/tv/${id}/${s}/${e}` },
  ],
  movieServers: [
    { name: "VidGold", build: (id) => `https://player.vidgold.net/embed/movie/${id}` },
    { name: "MoonFlix", build: (id) => `https://player.moonflix.website/movie/${id}` },
    { name: "VidRift", build: (id) => `https://embed.vidrift.net/embed/movie/${id}?brandColor=e50914` },
    { name: "Vidly", build: (id) => `https://vidly.pro/movie/${id}?color=e50914` },
    { name: "BingeAPI", build: (id) => `https://bingeapi.st/embed/movie/${id}` },
    { name: "PlayAPI", build: (id) => `https://playapi1.pages.dev/embed/movie/${id}` },
  ],
};

export const BLOGGER_SOURCES = [
  { id: 11, name: "A2Z Anime Hindi", origin: "https://www.a2zanimehindi.in" },
  { id: 14, name: "Old Toons 4 Life", origin: "https://www.oldtoons4life.co.in" },
  { id: 16, name: "Toonplex", origin: "https://www.toonplex.org" },
  { id: 27, name: "AnimeHindiTV", origin: "https://www.animehinditv.com" },
  { id: 37, name: "AniCreator", origin: "https://www.anicreator.in" },
  { id: 45, name: "Js Anime Hindi", origin: "https://jsanimehindi.blogspot.com" },
];

export const RSS_SITEMAP_SOURCES = [
  { id: 2, name: "AnimeDekho", url: "https://animedekho.tv/", feed: "https://animedekho.tv/feed/" },
  { id: 3, name: "Anime World", url: "https://animeworld.live/", feed: "https://animeworld.live/feed/" },
  { id: 4, name: "TOONo", url: "https://toono.app/", feed: "https://toono.app/feed/" },
  { id: 5, name: "Anime Flash", url: "https://www.animeflash.live/", feed: "https://www.animeflash.live/feed/" },
  { id: 8, name: "AnimeSolo", url: "https://animesolo.net/", feed: "https://animesolo.net/feed/" },
  { id: 9, name: "Anime Sky", url: "https://animesky.app/", feed: "https://animesky.app/feed/" },
  { id: 19, name: "DubbKar", url: "https://dubbkar.com/", feed: "https://dubbkar.com/feed/" },
  { id: 20, name: "Hindi Anime", url: "https://hindi-anime.com/", feed: "https://hindi-anime.com/feed/" },
  { id: 21, name: "AniXoHindi", url: "https://anixohindi.cc/", feed: "https://anixohindi.cc/feed/" },
  { id: 23, name: "KaiAnime", url: "https://kaianime.me/", feed: "https://kaianime.me/feed/" },
  { id: 24, name: "AniVoice Studio", url: "https://anivoicestudio.com/", feed: "https://anivoicestudio.com/feed/" },
  { id: 26, name: "SHIKAI", url: "https://shikai.biz/", feed: "https://shikai.biz/feed/" },
  { id: 30, name: "Animedub", url: "https://animedub.app/", feed: "https://animedub.app/feed/" },
  { id: 31, name: "Anime Hindi Dub", url: "https://animehindidub.com/", feed: "https://animehindidub.com/feed/" },
  { id: 32, name: "StreamFliz", url: "https://streamfliz.com/", feed: "https://streamfliz.com/feed/" },
  { id: 35, name: "Hello Anime", url: "https://helloanime.in/", feed: "https://helloanime.in/feed/" },
  { id: 36, name: "Animerulz", url: "https://animerulz.co.in/", feed: "https://animerulz.co.in/feed/" },
  { id: 40, name: "Hindi Anime Verse", url: "https://hindianimeverse.org/", feed: "https://hindianimeverse.org/feed/" },
  { id: 43, name: "Multimovies", url: "https://multimovies.watch/genre/anime-hindi/", feed: "https://multimovies.watch/feed/" },
  { id: 44, name: "We Are Anime Fans", url: "https://waanimefans.wordpress.com/", feed: "https://waanimefans.wordpress.com/feed/" },
  { id: 56, name: "Desi Movie Links", url: "https://desimovielinks.net/movies/anime/", feed: "https://desimovielinks.net/feed/" },
  { id: 57, name: "AllMovieLand", url: "https://allmovieland.now/movies/anime/", feed: "https://allmovieland.now/feed/" },
  { id: 58, name: "Movies Mela", url: "https://moviesmela.com.pk/genre/Animation", feed: "https://moviesmela.com.pk/feed/" },
  { id: 59, name: "Watch Online Movies", url: "https://www.watchonline-movies.com.pk/category/animated-hindi-movies/", feed: "https://www.watchonline-movies.com.pk/feed/" },
  { id: 61, name: "Desi Cinemas", url: "https://www.desicinemas.pk/ani-mation/", feed: "https://www.desicinemas.pk/feed/" },
];

export const SKIPPED_SOURCES = [
  { id: 1, name: "Kartoons", reason: "Turnstile/auth protected" },
  { id: 7, name: "ToonStream", reason: "Offline / DNS dead" },
  { id: 13, name: "Cool Toons India", reason: "Offline / DNS dead" },
  { id: 28, name: "Anime Hindi Dubbed", reason: "Offline / DNS dead" },
  { id: 41, name: "Saanime", reason: "Offline / DNS dead" },
  { id: 47, name: "Kahani Korner", reason: "No per-title catalog" },
  { id: 48, name: "Urdu Kidzz", reason: "No per-title catalog" },
  { id: 54, name: "Appu Series", reason: "Education store (out of scope)" },
  { id: 60, name: "SaiCord", reason: "Cloudflare challenge protected" },
];
