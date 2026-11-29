/** @type {import('next').NextConfig} */
const basePath = "";
const nextConfig = {
  output: "standalone",
  basePath,
  serverActions: {
    bodySizeLimit: "12mb",
  },
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "images.unsplash.com", pathname: "/**" },
      { protocol: "https", hostname: "polanki.pl", pathname: "/showcase/**" },
      { protocol: "https", hostname: "odart.pl", pathname: "/wp-content/uploads/**" },
      { protocol: "https", hostname: "www.odart.pl", pathname: "/wp-content/uploads/**" },
      { protocol: "https", hostname: "dev.rafalkowalkowski.pl", pathname: "/demo/**" },
      { protocol: "https", hostname: "rafalkowalkowski.pl", pathname: "/wp-content/uploads/**" },
      { protocol: "https", hostname: "www.rafalkowalkowski.pl", pathname: "/wp-content/uploads/**" },
      { protocol: "https", hostname: "i.ytimg.com", pathname: "/vi/**" },
    ],
  },
  env: {
    NEXT_PUBLIC_BASE_PATH: basePath,
  },
  async redirects() {
    return [
      {
        source: "/awaria-it",
        destination: "/pogotowie-it/",
        permanent: true,
        has: [{ type: "host", value: "odart.pl" }],
      },
      {
        source: "/awaria-it/",
        destination: "/pogotowie-it/",
        permanent: true,
        has: [{ type: "host", value: "odart.pl" }],
      },
      {
        source: "/awaria-it",
        destination: "/pogotowie-it/",
        permanent: true,
        has: [{ type: "host", value: "www.odart.pl" }],
      },
      {
        source: "/awaria-it/",
        destination: "/pogotowie-it/",
        permanent: true,
        has: [{ type: "host", value: "www.odart.pl" }],
      },
      {
        source: "/strona-gabinetu",
        destination: "/strona-kosmetyczki",
        permanent: true,
      },
      {
        source: "/strona-gabinetu/:path*",
        destination: "/strona-kosmetyczki/:path*",
        permanent: true,
      },
      // Jedna kanoniczna wersja URL bez końcowego „/” (unik duplikatów w GSC).
      {
        source: "/produkt/:slug/",
        destination: "/produkt/:slug",
        permanent: true,
        has: [{ type: "host", value: "odart.pl" }],
      },
      {
        source: "/produkt/:slug/",
        destination: "/produkt/:slug",
        permanent: true,
        has: [{ type: "host", value: "www.odart.pl" }],
      },
      {
        source: "/portal/zabieg/:slug/",
        destination: "/portal/zabieg/:slug",
        permanent: true,
      },
      {
        source: "/portal/gabinety/:path*/",
        destination: "/portal/gabinety/:path*",
        permanent: true,
      },
      {
        source: "/portal/gabinet/:slug/",
        destination: "/portal/gabinet/:slug",
        permanent: true,
      },
      // RODO 2026-11-17: ICEHAIR — usunięcie imienia/nazwiska z URL, zachowanie wizytówki
      {
        source: "/portal/gabinet/icehair-gdansk-hanna-kovalova-gdansk",
        destination: "/portal/gabinet/icehair-gdansk",
        permanent: true,
      },
      {
        source: "/portal/gabinet/icehair-gdansk-hanna-kovalova-gdansk/:path*",
        destination: "/portal/gabinet/icehair-gdansk/:path*",
        permanent: true,
      },
      {
        source: "/portal/artykuly/:slug/",
        destination: "/portal/artykuly/:slug",
        permanent: true,
      },
      {
        source: "/portfolio/:slug/",
        destination: "/portfolio/:slug",
        permanent: true,
      },
      {
        source: "/zabiegi/",
        destination: "/zabiegi",
        permanent: true,
      },
      {
        source: "/portal/",
        destination: "/portal",
        permanent: true,
      },
      {
        source: "/portfolio/",
        destination: "/portfolio",
        permanent: true,
      },
      {
        source: "/restauracja-zlota",
        destination: "https://zamow.odart.pl/restauracja-zlota",
        permanent: true,
      },
      {
        source: "/restauracja-zlota/:path*",
        destination: "https://zamow.odart.pl/restauracja-zlota",
        permanent: true,
      },
      // SEO: przyjazne URL pod „gabinet kosmetyczny {miasto}” → kanoniczna lista miast.
      {
        source: "/gabinet-kosmetyczny-:city",
        destination: "/portal/gabinety/:city",
        permanent: true,
      },
      {
        source: "/gabinet-koszalin",
        destination: "/portal/gabinety/koszalin",
        permanent: true,
      },
      {
        source: "/gabinet-kolobrzeg",
        destination: "/portal/gabinety/kolobrzeg",
        permanent: true,
      },
      {
        source: "/gabinet-warszawa",
        destination: "/portal/gabinety/warszawa",
        permanent: true,
      },
      // Synonimy fraz B2B → jeden landing.
      {
        source: "/strona-dla-gabinetu",
        destination: "/strona-internetowa-dla-gabinetu-kosmetycznego",
        permanent: true,
      },
      {
        source: "/strona-internetowa-dla-gabinetu",
        destination: "/strona-internetowa-dla-gabinetu-kosmetycznego",
        permanent: true,
      },
      {
        source: "/strona-dla-kosmetyczki",
        destination: "/strona-internetowa-dla-kosmetyczek",
        permanent: true,
      },
      // Krótkie URL z GSC / starych linków → kanoniczne landingu ODART.
      {
        source: "/pozycjonowanie",
        destination: "/pozycjonowanie-seo",
        permanent: true,
        has: [{ type: "host", value: "odart.pl" }],
      },
      {
        source: "/pozycjonowanie/",
        destination: "/pozycjonowanie-seo",
        permanent: true,
        has: [{ type: "host", value: "odart.pl" }],
      },
      {
        source: "/pozycjonowanie",
        destination: "/pozycjonowanie-seo",
        permanent: true,
        has: [{ type: "host", value: "www.odart.pl" }],
      },
      {
        source: "/pozycjonowanie/",
        destination: "/pozycjonowanie-seo",
        permanent: true,
        has: [{ type: "host", value: "www.odart.pl" }],
      },
      {
        source: "/administracja-wordpress",
        destination: "/administracja-stron-internetowych-wordpress",
        permanent: true,
        has: [{ type: "host", value: "odart.pl" }],
      },
      {
        source: "/administracja-wordpress/",
        destination: "/administracja-stron-internetowych-wordpress",
        permanent: true,
        has: [{ type: "host", value: "odart.pl" }],
      },
      {
        source: "/administracja-wordpress",
        destination: "/administracja-stron-internetowych-wordpress",
        permanent: true,
        has: [{ type: "host", value: "www.odart.pl" }],
      },
      {
        source: "/administracja-wordpress/",
        destination: "/administracja-stron-internetowych-wordpress",
        permanent: true,
        has: [{ type: "host", value: "www.odart.pl" }],
      },
    ];
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Frame-Options", value: "DENY" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-XSS-Protection", value: "1; mode=block" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(self), geolocation=()" },
          // Bez includeSubDomains — osobne hosty (salon / wet / gabinet) mają własne certy i polityki.
          { key: "Strict-Transport-Security", value: "max-age=31536000" },
          // Report-Only: nie blokuje; zbiera naruszenia przed twardym CSP.
          {
            key: "Content-Security-Policy-Report-Only",
            value:
              "default-src 'self'; base-uri 'self'; object-src 'none'; frame-ancestors 'none'; " +
              "img-src 'self' data: blob: https:; font-src 'self' data:; " +
              "style-src 'self' 'unsafe-inline'; " +
              "script-src 'self' 'unsafe-inline' 'unsafe-eval'; " +
              "connect-src 'self' https: wss:; " +
              "form-action 'self';",
          },
        ],
      },
      {
        source: "/opieka-it-dla-firm-kolobrzeg",
        headers: [{ key: "Cache-Control", value: "no-store, must-revalidate" }],
      },
      {
        source: "/opieka-it-dla-firm-kolobrzeg/",
        headers: [{ key: "Cache-Control", value: "no-store, must-revalidate" }],
      },
      {
        source: "/opieka-it-dla-firm-kolobrzeg/:path*",
        headers: [{ key: "Cache-Control", value: "no-store, must-revalidate" }],
      },
    ];
  },
};

module.exports = nextConfig;
