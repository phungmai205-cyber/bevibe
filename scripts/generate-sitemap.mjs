/**
 * Auto-generate sitemap.xml for beVIBE (https://bevibe.vn)
 * Includes:
 * 1. Home and main category pages
 * 2. Brand landing pages
 * 3. Company information & contact pages
 * 4. All blog posts
 * 5. All active selling products (fetched from Supabase with local catalog fallback)
 *    Standardized with SEO Vietnamese non-accented slugs (/san-pham/<slug>)
 *
 * Output: public/sitemap.xml and dist/sitemap.xml (alongside index.html)
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const DOMAIN = 'https://bevibe.vn';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const today = new Date().toISOString().split('T')[0];

async function main() {
  console.log('--- Generating sitemap.xml for beVIBE ---');

  // Load slug mappings
  let PRODUCT_SLUGS = {};
  let getProductSlug = (id) => id;
  try {
    const slugsPath = pathToFileURL(path.join(root, 'assets/js/slugs.js')).href;
    const slugsModule = await import(slugsPath);
    PRODUCT_SLUGS = slugsModule.PRODUCT_SLUGS || {};
    if (slugsModule.getProductSlug) {
      getProductSlug = slugsModule.getProductSlug;
    }
    console.log(`Loaded ${Object.keys(PRODUCT_SLUGS).length} product slug definitions.`);
  } catch (err) {
    console.warn('Could not load slugs.js:', err.message);
  }

  // 1. Core Pages (Priority & Change Frequency)
  const urls = [
    { loc: `${DOMAIN}/`, priority: '1.0', changefreq: 'daily', lastmod: today },
    { loc: `${DOMAIN}/san-pham`, priority: '0.9', changefreq: 'daily', lastmod: today },
    { loc: `${DOMAIN}/thuc-pham-chuc-nang`, priority: '0.9', changefreq: 'daily', lastmod: today },
    { loc: `${DOMAIN}/thuong-hieu`, priority: '0.8', changefreq: 'weekly', lastmod: today },
    { loc: `${DOMAIN}/thuong-hieu/dr-bargo`, priority: '0.8', changefreq: 'weekly', lastmod: today },
    { loc: `${DOMAIN}/thuong-hieu/neuraderm`, priority: '0.8', changefreq: 'weekly', lastmod: today },
    { loc: `${DOMAIN}/thuong-hieu/smib`, priority: '0.8', changefreq: 'weekly', lastmod: today },
    { loc: `${DOMAIN}/ve-bevibe`, priority: '0.7', changefreq: 'monthly', lastmod: today },
    { loc: `${DOMAIN}/gioi-thieu-cong-ty`, priority: '0.7', changefreq: 'monthly', lastmod: today },
    { loc: `${DOMAIN}/nguoi-lanh-dao`, priority: '0.7', changefreq: 'monthly', lastmod: today },
    { loc: `${DOMAIN}/blog`, priority: '0.7', changefreq: 'daily', lastmod: today },
    { loc: `${DOMAIN}/lien-he`, priority: '0.6', changefreq: 'monthly', lastmod: today }
  ];

  // 2. Blog Posts
  try {
    const blogModulePath = pathToFileURL(path.join(root, 'assets/js/blog.js')).href;
    const { blogPosts = [] } = await import(blogModulePath);
    blogPosts.forEach((post) => {
      if (post && post.slug) {
        urls.push({
          loc: `${DOMAIN}/blog/${encodeURIComponent(post.slug)}`,
          priority: '0.7',
          changefreq: 'weekly',
          lastmod: post.date || today
        });
      }
    });
    console.log(`Added ${blogPosts.length} blog posts to sitemap.`);
  } catch (err) {
    console.warn('Could not load blogPosts:', err.message);
  }

  // 3. Products: Fetch from Supabase (with catalog fallback)
  const productSet = new Map(); // id -> { id, slug, lastmod }

  // A. Try loading from Supabase public.products
  try {
    const configPath = pathToFileURL(path.join(root, 'assets/js/order-config.js')).href;
    const { SUPABASE_URL, SUPABASE_ANON_KEY } = await import(configPath);

    if (SUPABASE_URL && SUPABASE_ANON_KEY) {
      console.log('Fetching active products from Supabase...');
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 6000);

      const res = await fetch(`${SUPABASE_URL}/rest/v1/products?select=id,slug,active,updated_at&active=eq.true`, {
        headers: {
          'apikey': SUPABASE_ANON_KEY,
          'Authorization': `Bearer ${SUPABASE_ANON_KEY}`
        },
        signal: controller.signal
      });
      clearTimeout(timeoutId);

      if (res.ok) {
        const rows = await res.json();
        if (Array.isArray(rows) && rows.length > 0) {
          rows.forEach((r) => {
            if (r.id) {
              const lm = r.updated_at ? r.updated_at.split('T')[0] : today;
              const slug = r.slug || getProductSlug(r.id);
              productSet.set(r.id, { id: r.id, slug, lastmod: lm });
            }
          });
          console.log(`Loaded ${rows.length} active products from Supabase.`);
        } else {
          console.log('Supabase products table returned 0 active items, using local catalog fallback.');
        }
      } else {
        console.warn(`Supabase returned status ${res.status}, using local catalog fallback.`);
      }
    }
  } catch (err) {
    console.warn(`Supabase fetch skipped (${err.message}), using local catalog.`);
  }

  // B. Fallback / Enrichment from local catalog (translations.js & prices.js)
  try {
    const transPath = pathToFileURL(path.join(root, 'assets/js/translations.js')).href;
    const { brandsData = [], tpcnData = [] } = await import(transPath);

    const localProducts = [];
    [...brandsData, ...tpcnData].forEach((b) => {
      (b.productsVi || []).forEach((p) => {
        if (p && p.id && !productSet.has(p.id)) {
          const slug = p.slug || getProductSlug(p.id);
          productSet.set(p.id, { id: p.id, slug, lastmod: today });
          localProducts.push(p.id);
        }
      });
    });

    if (localProducts.length > 0) {
      console.log(`Merged ${localProducts.length} products from catalog definitions.`);
    }
  } catch (err) {
    console.warn('Could not load local translations:', err.message);
  }

  // Add all products to URLs with SEO slugs
  for (const [id, info] of productSet.entries()) {
    const slug = info.slug || getProductSlug(id);
    urls.push({
      loc: `${DOMAIN}/san-pham/${encodeURIComponent(slug)}`,
      priority: '0.8',
      changefreq: 'weekly',
      lastmod: info.lastmod || today
    });
  }

  console.log(`Total URLs in sitemap: ${urls.length} (including ${productSet.size} products)`);

  // 4. Construct XML format
  const xmlEntries = urls.map((u) => `  <url>
    <loc>${u.loc}</loc>
    <lastmod>${u.lastmod}</lastmod>
    <changefreq>${u.changefreq}</changefreq>
    <priority>${u.priority}</priority>
  </url>`).join('\n');

  const xmlContent = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${xmlEntries}
</urlset>
`;

  // 5. Write to public/ and dist/
  const publicDir = path.join(root, 'public');
  if (!fs.existsSync(publicDir)) fs.mkdirSync(publicDir, { recursive: true });

  const publicSitemap = path.join(publicDir, 'sitemap.xml');
  fs.writeFileSync(publicSitemap, xmlContent, 'utf8');
  console.log(`Wrote sitemap: ${publicSitemap}`);

  const distDir = path.join(root, 'dist');
  if (fs.existsSync(distDir)) {
    const distSitemap = path.join(distDir, 'sitemap.xml');
    fs.writeFileSync(distSitemap, xmlContent, 'utf8');
    console.log(`Wrote sitemap: ${distSitemap}`);

    // Ensure .htaccess and robots.txt are also in dist/
    const htaccessSrc = path.join(publicDir, '.htaccess');
    const htaccessDist = path.join(distDir, '.htaccess');
    if (fs.existsSync(htaccessSrc)) {
      fs.copyFileSync(htaccessSrc, htaccessDist);
      console.log(`Ensured .htaccess in dist: ${htaccessDist}`);
    }

    const robotsSrc = path.join(publicDir, 'robots.txt');
    const robotsDist = path.join(distDir, 'robots.txt');
    if (fs.existsSync(robotsSrc)) {
      fs.copyFileSync(robotsSrc, robotsDist);
      console.log(`Ensured robots.txt in dist: ${robotsDist}`);
    }
  }

  console.log('✓ sitemap.xml generation complete!');
}

main().catch((err) => {
  console.error('Failed to generate sitemap.xml:', err);
  process.exit(1);
});
