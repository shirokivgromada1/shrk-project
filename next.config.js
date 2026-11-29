module.exports = {
  // Lets the server build into a separate folder while the live site keeps
  // serving from .next (see deploy.sh on the server). Unset = default ".next".
  distDir: process.env.NEXT_DIST_DIR || ".next",
  sassOptions: {
    prependData: `@import "pages/variables.scss";`,
  },
  env: {
    BASE_URL: process.env.BASE_URL,
  },
  images: {
    dangerouslyAllowSVG: true,
    domains: ["assets.tina.io"],
    remotePatterns: [
      {
        protocol: "https",
        hostname: "assets.tina.io",
      },
    ],
  },
  webpack(config) {
    config.module.rules.push({
      test: /\.svg$/,
      use: ["@svgr/webpack"],
    });
    return config;
  },
  async rewrites() {
    return [
      {
        source: "/",
        destination: "/home",
      },
      {
        source: "/admin",
        destination: "/admin/index.html",
      },
    ];
  },
};
