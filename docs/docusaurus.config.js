// @ts-check
import { themes as prismThemes } from "prism-react-renderer";
import { createRequire } from "module";

const require = createRequire(import.meta.url);

/**
 * The OpenAPI theme's code samples (postman-code-generators) import Node's `path`, which webpack 5
 * no longer polyfills for the browser.
 */
function nodePathFallback() {
  return {
    name: "node-path-fallback",
    configureWebpack() {
      return { resolve: { fallback: { path: require.resolve("path-browserify") } } };
    },
  };
}

/**
 * Writes build/llms-full.txt: the source text of every docs page that static/llms.txt links to, in the
 * same order, for AI agents that want the docs in one file. llms.txt stays hand-written and is the
 * single list of pages; the build fails if it links to a page that does not exist.
 */
function llmsFullTxt() {
  const fs = require("fs");
  const path = require("path");
  const SITE = "https://docs.kryptos.io";
  return {
    name: "llms-full-txt",
    async postBuild({ outDir, routesPaths, siteDir }) {
      const docsDir = path.join(siteDir, "docs");
      const frontMatter = (src) => src.match(/^---\n([\s\S]*?)\n---\n?/);
      // Map each docs route ("/docs/<dir>/<id>") to its source file, using the front matter id.
      const byRoute = new Map();
      const walk = (dir) => {
        for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
          const file = path.join(dir, entry.name);
          if (entry.isDirectory()) walk(file);
          else if (/\.mdx?$/.test(entry.name)) {
            const fm = frontMatter(fs.readFileSync(file, "utf8"));
            const id = fm?.[1].match(/^id:\s*"?([^"\n]+)"?\s*$/m)?.[1];
            const rel = path.relative(docsDir, dir).split(path.sep).filter(Boolean);
            const base = id ?? entry.name.replace(/(\.info|\.tag)?\.mdx?$/, "");
            byRoute.set(`/docs/${[...rel, base].join("/")}`, file);
          }
        }
      };
      walk(docsDir);

      const index = fs.readFileSync(path.join(siteDir, "static", "llms.txt"), "utf8");
      const links = [...index.matchAll(/^- \[([^\]]+)\]\((https:\/\/docs\.kryptos\.io(\/[^)]*))\)/gm)];
      const sections = [];
      for (const [, title, url, route] of links) {
        const file = byRoute.get(route);
        if (!file || !routesPaths.includes(route)) {
          throw new Error(`static/llms.txt links to ${url}, which is not a docs page in this build`);
        }
        const src = fs.readFileSync(file, "utf8");
        const body = src
          .slice(frontMatter(src)?.[0].length ?? 0)
          .replace(/^import .*$\n?/gm, "")
          .trim();
        sections.push(`# ${title}\n\nSource: ${url}\n\n${body}\n`);
      }
      const header = index.split("\n## ")[0].trim();
      fs.writeFileSync(path.join(outDir, "llms-full.txt"), `${header}\n\n${sections.join("\n---\n\n")}`);
    },
  };
}

/** @type {import('@docusaurus/types').Config} */
const config = {
  title: "Kryptos",
  tagline: "One API for all crypto portfolio data",
  favicon: "img/favicon.png",

  url: "https://docs.kryptos.io",
  baseUrl: "/",

  organizationName: "kryptoskatt",
  projectName: "kryptos-docs",

  onBrokenLinks: "throw",
  onBrokenMarkdownLinks: "warn",

  headTags: [
    {
      tagName: "meta",
      attributes: {
        name: "keywords",
        content:
          "kryptos, kryptos api, crypto api, cryptocurrency api, portfolio api, " +
          "crypto portfolio tracker, blockchain api, defi api, nft api, " +
          "crypto tax api, crypto transactions api, crypto holdings api, " +
          "exchange api, wallet api, web3 api, crypto data api, " +
          "crypto integration, crypto connect, oauth crypto, " +
          "bitcoin api, ethereum api, solana api, " +
          "crypto developer tools, fintech api, digital asset api, " +
          "crypto analytics api, portfolio management api, " +
          "multi-chain api, cross-chain api, unified crypto api",
      },
    },
    {
      tagName: "meta",
      attributes: {
        name: "description",
        content:
          "Kryptos API documentation — connect to 5,500+ exchanges, wallets, and blockchains. " +
          "Access crypto holdings, transactions, DeFi positions, NFTs, and tax data through one unified API.",
      },
    },
    {
      tagName: "meta",
      attributes: {
        property: "og:title",
        content: "Kryptos API Documentation",
      },
    },
    {
      tagName: "meta",
      attributes: {
        property: "og:description",
        content:
          "One API for all crypto portfolio data. Connect 5,500+ integrations across exchanges, wallets, and blockchains.",
      },
    },
    {
      tagName: "meta",
      attributes: {
        name: "twitter:title",
        content: "Kryptos API Documentation",
      },
    },
    {
      tagName: "meta",
      attributes: {
        name: "twitter:description",
        content:
          "One API for all crypto portfolio data. Connect 5,500+ integrations across exchanges, wallets, and blockchains.",
      },
    },
  ],

  i18n: {
    defaultLocale: "en",
    locales: ["en"],
  },

  themes: [
    "docusaurus-theme-openapi-docs",
    [
      "@easyops-cn/docusaurus-search-local",
      {
        hashed: true,
        indexBlog: false,
        docsRouteBasePath: "/docs",
        highlightSearchTermsOnTargetPage: true,
        searchResultLimits: 8,
        explicitSearchResultPath: true,
      },
    ],
  ],

  plugins: [
    [
      // Free, MIT-licensed: generates one page per endpoint into docs/api-reference.
      // Regenerate after updating the spec: npm run gen-api
      "docusaurus-plugin-openapi-docs",
      {
        id: "api",
        docsPluginId: "classic",
        config: {
          kryptos: {
            // Generated from the backend specs by
            // backend-v2/apps/swagger-service/scripts/export-public-spec.ts
            specPath: "static/openapi/kryptos-public.json",
            outputDir: "docs/api-reference",
            downloadUrl: "/openapi/kryptos-public.json",
            // Custom landing page and endpoint pages: src/api/openapiPages.cjs
            markdownGenerators: require("./src/api/openapiPages.cjs"),
            hideSendButton: false,
            showSchemas: false,
            sidebarOptions: {
              groupPathsBy: "tagGroup",
              categoryLinkSource: "tag",
              sidebarCollapsed: true,
            },
          },
        },
      },
    ],
    "docusaurus-plugin-sass",
    nodePathFallback,
    llmsFullTxt,
  ],

  presets: [
    [
      "classic",
      {
        docs: {
          sidebarPath: "./sidebars.js",
          docItemComponent: "@theme/ApiItem",
          // Generated tag pages replaced by the hand-written resource pages (TAG_PAGES in sidebars.js).
          exclude: [
            "api-reference/{assets,contacts,counterparties,holdings,integrations,labels-types,ledgers,portfolios,providers,spam,transactions,users}.tag.mdx",
          ],
        },
        blog: false,
        theme: {
          customCss: "./src/css/custom.css",
        },
        sitemap: {
          changefreq: "weekly",
          priority: 0.5,
        },
      },
    ],
  ],

  themeConfig: {
    image: "img/logo.png",
    metadata: [
      { name: "robots", content: "index, follow" },
      { name: "theme-color", content: "#10b981" },
      { name: "twitter:card", content: "summary" },
    ],
    colorMode: {
      defaultMode: "dark",
      disableSwitch: false,
      respectPrefersColorScheme: true,
    },
    navbar: {
      title: "Kryptos",
      logo: {
        alt: "Kryptos",
        src: "img/logo.png",
      },
      items: [
        {
          type: "docSidebar",
          sidebarId: "docs",
          label: "Guides",
          position: "left",
        },
        {
          type: "docSidebar",
          sidebarId: "apiReference",
          label: "API Reference",
          position: "left",
        },
        {
          to: "/docs/changelog",
          label: "Changelog",
          position: "left",
        },
        {
          href: "https://dashboard.kryptos.io/",
          label: "Developer Portal",
          position: "right",
        },
        {
          href: "https://github.com/Kryptoskatt/Kryptos-Standard-Docs",
          position: "right",
          className: "header-github-link",
          "aria-label": "GitHub",
        },
      ],
    },
    footer: {
      links: [
        {
          title: "Documentation",
          items: [
            { label: "Getting Started", to: "/docs/intro" },
            { label: "Authentication", to: "/docs/authentication/oauth" },
            { label: "API Reference", to: "/docs/api-reference/kryptos-api" },
          ],
        },
        {
          title: "Resources",
          items: [
            {
              label: "Developer Portal",
              href: "https://dashboard.kryptos.io/",
            },
            { label: "GitHub", href: "https://github.com/Kryptoskatt" },
            { label: "Changelog", to: "/docs/changelog" },
          ],
        },
        {
          title: "Support",
          items: [
            { label: "Email Support", href: "mailto:support@kryptos.io" },
            { label: "Website", href: "https://kryptos.io" },
          ],
        },
      ],
      copyright: `\u00A9 ${new Date().getFullYear()} Kryptos. All rights reserved.`,
    },
    // Code samples on the generated API pages, in this order (curl first).
    languageTabs: [
      { highlight: "bash", language: "curl", logoClass: "curl" },
      { highlight: "javascript", language: "nodejs", logoClass: "nodejs", variant: "axios" },
      { highlight: "python", language: "python", logoClass: "python", variant: "requests" },
    ],
    prism: {
      theme: prismThemes.github,
      darkTheme: prismThemes.dracula,
      additionalLanguages: [
        "bash",
        "json",
        "typescript",
        "python",
        "php",
        "go",
        "java",
      ],
    },
  },
};

export default config;
