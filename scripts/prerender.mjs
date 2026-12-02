/**
 * beVIBE — Static Site Pre-renderer (SSG)
 * Generates SEO-optimized static HTML for:
 * 1. Product pages (/san-pham/[slug]) with:
 *    - <title> < 60 chars: "[Tên sản phẩm] chính hãng | beVIBE"
 *    - <meta name="description"> 140-160 chars: công dụng chính, loại da, "chính hãng Hàn Quốc", "giao nhanh"
 *    - <link rel="canonical" href="https://bevibe.vn/san-pham/[slug]">
 *    - Duy nhất 1 thẻ <h1> là tên sản phẩm, kèm ảnh, giá, mô tả sản phẩm có sẵn trong HTML
 *    - Hoàn toàn KHÔNG chứa hero banner và các khối riêng của trang chủ
 *    - og:title, og:description, og:image, og:url, og:type
 *    - JSON-LD Product: name, image, description, brand, offers (price, priceCurrency VND, availability)
 * 2. Brand pages (/thuong-hieu/[slug]):
 *    - <title>: "[Tên thương hiệu] chính hãng – Mỹ phẩm Hàn Quốc | beVIBE"
 *    - Duy nhất 1 thẻ <h1> là tên thương hiệu, description riêng, canonical
 * 3. Blog pages (/blog/[slug]):
 *    - <title>: tiêu đề bài viết | Blog beVIBE
 *    - Duy nhất 1 thẻ <h1> là tiêu đề bài viết, description: đoạn tóm tắt bài viết, canonical
 * 4. Core static pages (/san-pham, /thuc-pham-chuc-nang, /thuong-hieu, /ve-bevibe, /gioi-thieu-cong-ty, /nguoi-lanh-dao, /blog, /lien-he):
 *    - title và description riêng, canonical, duy nhất 1 thẻ <h1>
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const DOMAIN = 'https://bevibe.vn';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const distDir = path.join(root, 'dist');

function escapeHtml(str = '') {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

function formatProductTitle(name) {
  const suffix = ' chính hãng | beVIBE';
  if ((name + suffix).length <= 58) {
    return name + suffix;
  }
  const maxLen = 58 - suffix.length - 3;
  return name.slice(0, maxLen).trim() + '...' + suffix;
}

function getSkinConcernText(id, concernTagsMap) {
  const tags = concernTagsMap[id] || [];
  if (tags.includes('scalp')) return 'tóc và da đầu yếu';
  if (tags.includes('repair')) return 'da yếu sau treatment';
  if (tags.includes('soothing')) return 'da nhạy cảm, dễ đỏ';
  if (tags.includes('hydration')) return 'da khô, thiếu ẩm';
  if (tags.includes('antiaging')) return 'da lão hóa, nếp nhăn';
  if (tags.includes('brightening')) return 'da xỉn màu, thâm nám';
  return 'mọi loại da';
}

function formatProductDescription(p, concernTagsMap) {
  const skin = getSkinConcernText(p.id, concernTagsMap);
  const benefit = p.tag || p.desc?.split('.')[0] || 'chăm sóc da chuyên sâu';

  let desc = `Mua ${p.name} chính hãng Hàn Quốc tại beVIBE. ${benefit}. Phù hợp cho ${skin}. Cam kết chuẩn CGMP, giao nhanh toàn quốc.`;
  desc = desc.replace(/\s+/g, ' ').trim();

  if (desc.length < 140) {
    desc = desc.replace('giao nhanh toàn quốc.', 'đảm bảo giao nhanh toàn quốc.');
  }
  if (desc.length < 140) {
    desc = desc.replace('tại beVIBE.', 'tại beVIBE Việt Nam.');
  }
  if (desc.length < 140) {
    desc += ' Tư vấn tận tâm.';
  }

  if (desc.length > 160) {
    const safeEnd = '. Cam kết chuẩn CGMP, giao nhanh toàn quốc.';
    const maxPrefixLen = 160 - safeEnd.length;
    let prefix = desc.slice(0, maxPrefixLen);
    const lastSpace = prefix.lastIndexOf(' ');
    if (lastSpace > 40) prefix = prefix.slice(0, lastSpace);
    desc = prefix + safeEnd;
  }

  if (desc.length > 160) {
    desc = desc.slice(0, 157).trim() + '...';
  }

  return desc;
}

function formatVnd(n) {
  if (!n || isNaN(n)) return 'Liên hệ';
  return new Intl.NumberFormat('vi-VN').format(n) + ' đ';
}

async function main() {
  console.log('=== Starting beVIBE SSG Prerendering ===');

  const baseHtmlPath = path.join(distDir, 'index.html');
  if (!fs.existsSync(baseHtmlPath)) {
    console.error('dist/index.html not found! Please run vite build first.');
    process.exit(1);
  }
  const baseHtml = fs.readFileSync(baseHtmlPath, 'utf8');

  // Split baseHtml into header (before <main>) and footer (after </main>)
  const mainStartTag = '<main>';
  const mainEndTag = '</main>';
  const mainStartIndex = baseHtml.indexOf(mainStartTag);
  const mainEndIndex = baseHtml.indexOf(mainEndTag);

  if (mainStartIndex === -1 || mainEndIndex === -1) {
    console.error('Could not find <main> and </main> in dist/index.html');
    process.exit(1);
  }

  const beforeMain = baseHtml.slice(0, mainStartIndex + mainStartTag.length);
  const afterMain = baseHtml.slice(mainEndIndex);

  // Load modules
  const transModule = await import(pathToFileURL(path.join(root, 'assets/js/translations.js')).href);
  const blogModule = await import(pathToFileURL(path.join(root, 'assets/js/blog.js')).href);
  const slugsModule = await import(pathToFileURL(path.join(root, 'assets/js/slugs.js')).href);
  const pricesModule = await import(pathToFileURL(path.join(root, 'assets/js/prices.js')).href);
  const shopModule = await import(pathToFileURL(path.join(root, 'assets/js/shop.js')).href);

  const { brandsData = [], tpcnData = [] } = transModule;
  const { blogPosts = [] } = blogModule;
  const { PRODUCT_SLUGS = {}, getProductSlug } = slugsModule;
  const { productPrices = {}, SOLD_OUT_CATEGORIES = [], SOLD_OUT_PRODUCT_IDS = [] } = pricesModule;
  const { CONCERN_TAGS = {} } = shopModule;

  const isProductSoldOut = (p) => {
    return (SOLD_OUT_PRODUCT_IDS && SOLD_OUT_PRODUCT_IDS.includes(p.id)) ||
      (SOLD_OUT_CATEGORIES && SOLD_OUT_CATEGORIES.includes(p.category)) ||
      productPrices[p.id]?.stock === 'Hết hàng' ||
      p.stock === 'Hết hàng';
  };

  // Compile all products
  const allProducts = [];
  brandsData.forEach(b => {
    (b.productsVi || []).forEach(p => {
      const pr = productPrices[p.id]?.price || null;
      const unit = productPrices[p.id]?.unit || p.spec || '';
      allProducts.push({
        ...p,
        price: pr,
        priceFormatted: pr ? formatVnd(pr) : 'Liên hệ',
        unit,
        brandId: b.id,
        brandName: b.name,
        slug: PRODUCT_SLUGS[p.id] || p.id,
        isSoldOut: isProductSoldOut(p)
      });
    });
  });

  tpcnData.forEach(b => {
    (b.productsVi || []).forEach(p => {
      const pr = productPrices[p.id]?.price || null;
      const unit = productPrices[p.id]?.unit || p.spec || '';
      allProducts.push({
        ...p,
        price: pr,
        priceFormatted: pr ? formatVnd(pr) : 'Liên hệ',
        unit,
        brandId: b.id,
        brandName: b.name,
        slug: PRODUCT_SLUGS[p.id] || p.id,
        isSoldOut: isProductSoldOut(p)
      });
    });
  });

  // Try loading live product updates from Supabase
  try {
    const configPath = pathToFileURL(path.join(root, 'assets/js/order-config.js')).href;
    const { SUPABASE_URL, SUPABASE_ANON_KEY } = await import(configPath);
    if (SUPABASE_URL && SUPABASE_ANON_KEY) {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 4000);
      const res = await fetch(`${SUPABASE_URL}/rest/v1/products?select=id,slug,price,active&active=eq.true`, {
        headers: { 'apikey': SUPABASE_ANON_KEY, 'Authorization': `Bearer ${SUPABASE_ANON_KEY}` },
        signal: controller.signal
      });
      clearTimeout(timeoutId);
      if (res.ok) {
        const rows = await res.json();
        if (Array.isArray(rows) && rows.length > 0) {
          console.log(`Loaded ${rows.length} live product rows from Supabase.`);
          rows.forEach(r => {
            const item = allProducts.find(p => p.id === r.id);
            if (item) {
              if (r.slug) item.slug = r.slug;
              if (r.price) {
                item.price = r.price;
                item.priceFormatted = formatVnd(r.price);
              }
            }
          });
        }
      }
    }
  } catch (err) {
    // offline/sandbox fallback to local catalog
  }

  // Hidden SPA placeholder sections: ensures client app.js hydration never encounters null elements
  const spaPlaceholders = `
    <!-- Hidden SPA containers: keeping full client-side routing compatibility -->
    <section class="page-hero" id="pageHero" hidden></section>
    <section class="counselor-portal-section" id="counselorPortalView" data-page-only hidden></section>
    <section class="blog-post-section" id="blogPost" data-page-only hidden><div class="container" id="blogPostBody"></div></section>
    <section class="blog-section" id="blog" data-page-only hidden></section>
    <section class="story-section" id="story" data-page-only hidden></section>
    <section class="company-section" id="company" data-page-only hidden></section>
    <section class="leadership-section" id="leadership" data-page-only hidden></section>
    <section class="products-section" id="products" hidden></section>
    <section class="brands-section" id="brands" hidden></section>
  `;

  let generatedCount = 0;

  // Render a clean, standalone HTML page
  function renderPage({ relativeUrl, title, description, canonicalUrl, ogImage, ogType = 'website', jsonLd, mainContent }) {
    let topPart = beforeMain;

    // 1. Replace <title>
    topPart = topPart.replace(/<title[^>]*>.*?<\/title>/i, `<title>${escapeHtml(title)}</title>`);

    // 2. Replace or inject <meta name="description">
    const descTag = `<meta name="description" content="${escapeHtml(description)}">`;
    if (topPart.includes('<meta name="description"')) {
      topPart = topPart.replace(/<meta\s+name=["']description["'][^>]*>/i, descTag);
    } else {
      topPart = topPart.replace('</head>', `  ${descTag}\n</head>`);
    }

    // 3. Inject canonical, Open Graph & JSON-LD
    const imageTag = ogImage ? `<meta property="og:image" content="${ogImage.startsWith('http') ? ogImage : DOMAIN + ogImage}">` : '';
    const extraHead = `
  <!-- SEO & Social Meta (Pre-rendered) -->
  <link rel="canonical" href="${canonicalUrl}">
  <meta property="og:title" content="${escapeHtml(title)}">
  <meta property="og:description" content="${escapeHtml(description)}">
  <meta property="og:url" content="${canonicalUrl}">
  <meta property="og:type" content="${ogType}">
  <meta property="og:site_name" content="beVIBE">
  <meta property="og:locale" content="vi_VN">
  ${imageTag}
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="${escapeHtml(title)}">
  <meta name="twitter:description" content="${escapeHtml(description)}">
  ${imageTag ? `<meta name="twitter:image" content="${ogImage.startsWith('http') ? ogImage : DOMAIN + ogImage}">` : ''}
  ${jsonLd ? `<script type="application/ld+json">\n${JSON.stringify(jsonLd, null, 2)}\n  </script>` : ''}
`;
    topPart = topPart.replace('</head>', `${extraHead}\n</head>`);

    // Assemble page: header + mainContent + spaPlaceholders + footer
    const fullHtml = `${topPart}\n${mainContent}\n${spaPlaceholders}\n${afterMain}`;

    // Verify H1 count
    const h1Matches = fullHtml.match(/<h1[^>]*>.*?<\/h1>/gis) || [];
    if (h1Matches.length !== 1) {
      console.warn(`WARNING: ${relativeUrl} has ${h1Matches.length} <h1> tags!`);
    }

    // Extract inner text of H1 for reporting
    let h1Text = '';
    if (h1Matches.length > 0) {
      h1Text = h1Matches[0].replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
    }

    // Write file to dist/<relativeUrl>/index.html
    const targetDir = path.join(distDir, relativeUrl);
    if (!fs.existsSync(targetDir)) {
      fs.mkdirSync(targetDir, { recursive: true });
    }
    const targetFile = path.join(targetDir, 'index.html');
    fs.writeFileSync(targetFile, fullHtml, 'utf8');
    generatedCount++;

    return { title, canonicalUrl, description, relativeUrl, h1Text };
  }

  // =========================================================================
  // 1. Pre-render Product Pages (/san-pham/[slug])
  // =========================================================================
  console.log(`Pre-rendering ${allProducts.length} product pages...`);
  const sampleProductPages = [];

  for (const p of allProducts) {
    const slug = p.slug;
    const title = formatProductTitle(p.name);
    const description = formatProductDescription(p, CONCERN_TAGS);
    const canonicalUrl = `${DOMAIN}/san-pham/${encodeURIComponent(slug)}`;
    const imageUrl = p.image?.startsWith('http') ? p.image : `${DOMAIN}${p.image}`;

    // 4. JSON-LD Product with offers (price, priceCurrency "VND", availability)
    const jsonLd = {
      '@context': 'https://schema.org/',
      '@type': 'Product',
      name: p.name,
      image: [imageUrl],
      description: p.desc || p.tag || description,
      sku: p.id,
      brand: {
        '@type': 'Brand',
        name: p.brandName
      },
      offers: {
        '@type': 'Offer',
        url: canonicalUrl,
        priceCurrency: 'VND',
        price: p.price || 0,
        priceValidUntil: '2027-12-31',
        availability: p.isSoldOut ? 'https://schema.org/OutOfStock' : 'https://schema.org/InStock',
        itemCondition: 'https://schema.org/NewCondition'
      }
    };

    const mainContent = `
    <!-- Pre-rendered Product Detail View: Contains exact H1, image, price, specs, description -->
    <section class="product-page is-prerendered" id="productPage" data-page-only style="padding-top: 24px;">
      <div class="pd-container">
        <nav class="pd-breadcrumb" aria-label="Breadcrumb" style="padding: 16px 0; font-size: 0.88rem; color: #6b7280;">
          <ol itemscope itemtype="https://schema.org/BreadcrumbList" style="display: flex; gap: 8px; list-style: none; margin: 0; padding: 0;">
            <li itemprop="itemListElement" itemscope itemtype="https://schema.org/ListItem">
              <a itemprop="item" href="/" style="color: #4b5563; text-decoration: none;"><span itemprop="name">Trang chủ</span></a>
              <meta itemprop="position" content="1" />
            </li>
            <li>/</li>
            <li itemprop="itemListElement" itemscope itemtype="https://schema.org/ListItem">
              <a itemprop="item" href="/san-pham" style="color: #4b5563; text-decoration: none;"><span itemprop="name">Sản phẩm</span></a>
              <meta itemprop="position" content="2" />
            </li>
            <li>/</li>
            <li itemprop="itemListElement" itemscope itemtype="https://schema.org/ListItem">
              <a itemprop="item" href="/thuong-hieu/${p.brandId}" style="color: #4b5563; text-decoration: none;"><span itemprop="name">${escapeHtml(p.brandName)}</span></a>
              <meta itemprop="position" content="3" />
            </li>
            <li>/</li>
            <li itemprop="itemListElement" itemscope itemtype="https://schema.org/ListItem">
              <strong itemprop="name" style="color: #111827;">${escapeHtml(p.name)}</strong>
              <meta itemprop="position" content="4" />
            </li>
          </ol>
        </nav>

        <div class="pd-grid" style="display: grid; grid-template-columns: repeat(auto-fit, minmax(320px, 1fr)); gap: 40px; margin-bottom: 40px;">
          <div class="pd-gallery">
            <div class="pd-main-img-wrap" style="background: #f9fafb; border-radius: 12px; overflow: hidden; text-align: center; padding: 20px;">
              <img src="${p.image}" alt="${escapeHtml(p.name)}" class="pd-main-img" style="max-width: 100%; height: auto; object-fit: contain; max-height: 480px;" fetchpriority="high">
            </div>
          </div>
          <div class="pd-info" style="display: flex; flex-direction: column; gap: 14px;">
            <span style="font-size: 0.85rem; font-weight: 700; text-transform: uppercase; letter-spacing: 0.05em; color: #3d6312;">
              ${escapeHtml(p.brandName)} · CHÍNH HÃNG HÀN QUỐC
            </span>
            <h1 class="pd-title" style="font-size: 2rem; font-weight: 800; color: #111827; margin: 0; line-height: 1.25;">
              ${escapeHtml(p.name)}
            </h1>
            ${p.tag ? `<p class="pd-tagline" style="font-size: 1.05rem; color: #4b5563; font-weight: 500; margin: 0;">${escapeHtml(p.tag)}</p>` : ''}
            
            <div class="pd-pricing" style="display: flex; align-items: baseline; gap: 12px; padding: 14px 0; border-top: 1px solid #f3f4f6; border-bottom: 1px solid #f3f4f6;">
              <strong class="pd-price" style="font-size: 1.75rem; font-weight: 800; color: #15803d;">
                ${p.priceFormatted}
              </strong>
              ${p.unit ? `<span class="pd-spec-badge" style="font-size: 0.88rem; color: #6b7280; background: #f3f4f6; padding: 4px 10px; border-radius: 4px;">Quy cách: ${escapeHtml(p.unit)}</span>` : ''}
              ${p.isSoldOut ? `<span class="pd-soldout-badge" style="background: #fee2e2; color: #dc2626; font-size: 0.85rem; font-weight: 700; padding: 4px 10px; border-radius: 4px;">TẠM HẾT HÀNG</span>` : ''}
            </div>

            <div class="pd-desc" style="color: #374151; line-height: 1.7; font-size: 0.98rem;">
              <p>${escapeHtml(p.desc || description)}</p>
            </div>

            ${p.benefits && p.benefits.length > 0 ? `
            <div class="pd-benefits-block" style="margin-top: 16px;">
              <h3 style="font-size: 1.05rem; font-weight: 700; color: #111827; margin-bottom: 8px;">Công dụng nổi bật:</h3>
              <ul style="margin: 0; padding-left: 20px; color: #4b5563; font-size: 0.92rem; line-height: 1.6;">
                ${p.benefits.map(b => `<li>${escapeHtml(b)}</li>`).join('')}
              </ul>
            </div>
            ` : ''}

            ${p.ingredients && p.ingredients.length > 0 ? `
            <div class="pd-ingredients-block" style="margin-top: 16px;">
              <h3 style="font-size: 1.05rem; font-weight: 700; color: #111827; margin-bottom: 8px;">Thành phần chính:</h3>
              <ul style="margin: 0; padding-left: 20px; color: #4b5563; font-size: 0.92rem; line-height: 1.6;">
                ${p.ingredients.map(i => `<li><strong>${escapeHtml(i.name)}</strong>${i.desc ? ` - <span>${escapeHtml(i.desc)}</span>` : ''}</li>`).join('')}
              </ul>
            </div>
            ` : ''}

            ${p.usage ? `
            <div class="pd-usage-block" style="margin-top: 16px;">
              <h3 style="font-size: 1.05rem; font-weight: 700; color: #111827; margin-bottom: 8px;">Hướng dẫn sử dụng:</h3>
              <div style="background: #fdf8f6; border: 1px dashed #f97316; border-radius: 6px; padding: 12px 16px; font-size: 0.9rem; color: #374151; line-height: 1.6; white-space: pre-line;">
                ${escapeHtml(p.usage)}
              </div>
            </div>
            ` : ''}

            <div class="pd-highlights" style="background: #f9fafb; padding: 16px; border-radius: 8px; border-left: 4px solid #3d6312; margin-top: 16px;">
              <ul style="margin: 0; padding-left: 20px; color: #374151; font-size: 0.92rem; line-height: 1.6;">
                <li>100% nhập khẩu chính ngạch Hàn Quốc, đầy đủ hóa đơn chứng từ.</li>
                <li>Đạt tiêu chuẩn kiểm nghiệm CGMP / KFDA an toàn cho làn da.</li>
                <li>Giao nhanh toàn quốc – Thanh toán khi nhận hàng (COD).</li>
              </ul>
            </div>

            <div style="margin-top: 8px;">
              ${p.isSoldOut ? `
              <a href="#/lien-he" class="btn-primary" style="display: inline-block; background: #6b7280; color: #ffffff; padding: 14px 32px; border-radius: 8px; font-weight: 700; text-decoration: none;">
                Tạm hết hàng — Liên hệ khi có hàng →
              </a>
              ` : `
              <a href="#/san-pham/${encodeURIComponent(slug)}" class="btn-primary" style="display: inline-block; background: #3d6312; color: #ffffff; padding: 14px 32px; border-radius: 8px; font-weight: 700; text-decoration: none;">
                Mua ngay / Thêm vào giỏ hàng →
              </a>
              `}
            </div>
          </div>
        </div>
      </div>
    </section>
    `;

    const res = renderPage({
      relativeUrl: `san-pham/${slug}`,
      title,
      description,
      canonicalUrl,
      ogImage: p.image,
      ogType: 'product',
      jsonLd,
      mainContent
    });

    if (sampleProductPages.length < 3) {
      sampleProductPages.push(res);
    }
  }

  // =========================================================================
  // 2. Pre-render Brand Pages (/thuong-hieu/[slug])
  // =========================================================================
  console.log(`Pre-rendering ${brandsData.length} brand pages...`);
  const sampleBrandPages = [];

  for (const b of brandsData) {
    const slug = b.id;
    const title = `${b.name} chính hãng – Mỹ phẩm Hàn Quốc | beVIBE`;
    let description = `Khám phá các dòng sản phẩm ${b.name} chính hãng Hàn Quốc phân phối độc quyền bởi beVIBE. ${b.descVi || ''}`.replace(/\s+/g, ' ').trim();
    if (description.length > 160) description = description.slice(0, 157) + '...';
    if (description.length < 140) description += ' Đầy đủ giấy tờ công bố, cam kết chính hãng 100%.';

    const canonicalUrl = `${DOMAIN}/thuong-hieu/${encodeURIComponent(slug)}`;
    const ogImage = b.coverImage || b.productsVi?.[0]?.image || '/assets/images/lineup.jpg';

    const jsonLd = {
      '@context': 'https://schema.org/',
      '@type': 'Brand',
      name: b.name,
      url: canonicalUrl,
      description: b.descVi || description,
      image: ogImage.startsWith('http') ? ogImage : `${DOMAIN}${ogImage}`
    };

    const mainContent = `
    <!-- Pre-rendered Brand View: Contains exact H1, brand description, product list -->
    <section class="brand-hero-prerender" style="padding: 48px 0; background: #fafafa; border-bottom: 1px solid #f3f4f6;">
      <div class="container" style="max-width: 1200px; margin: 0 auto; padding: 0 20px;">
        <nav class="breadcrumb" style="font-size: 0.88rem; color: #6b7280; margin-bottom: 16px;">
          <a href="/" style="color: #4b5563; text-decoration: none;">Trang chủ</a> / 
          <a href="/thuong-hieu" style="color: #4b5563; text-decoration: none;">Thương hiệu</a> / 
          <strong style="color: #111827;">${escapeHtml(b.name)}</strong>
        </nav>
        <span style="font-size: 0.85rem; font-weight: 700; text-transform: uppercase; color: #3d6312; letter-spacing: 0.05em;">
          THƯƠNG HIỆU PHÂN PHỐI ĐỘC QUYỀN TẠI VIỆT NAM
        </span>
        <h1 style="font-size: 2.5rem; font-weight: 800; color: #111827; margin: 10px 0 16px; line-height: 1.2;">
          ${escapeHtml(b.name)}
        </h1>
        <p style="font-size: 1.12rem; color: #4b5563; max-width: 860px; line-height: 1.7; margin-bottom: 20px;">
          ${escapeHtml(b.descVi || description)}
        </p>
        <div style="font-size: 0.95rem; color: #374151; font-weight: 600;">
          Xuất xứ: ${escapeHtml(b.origin || 'Seoul, Hàn Quốc')} · Tiêu chuẩn kiểm nghiệm CGMP / KFDA
        </div>
      </div>
    </section>

    <section class="brand-products-prerender" style="padding: 48px 0;">
      <div class="container" style="max-width: 1200px; margin: 0 auto; padding: 0 20px;">
        <h2 style="font-size: 1.5rem; font-weight: 700; color: #111827; margin-bottom: 24px;">Các sản phẩm tiêu biểu ${escapeHtml(b.name)}</h2>
        <div style="display: grid; grid-template-columns: repeat(auto-fill, minmax(260px, 1fr)); gap: 24px;">
          ${(b.productsVi || []).map(p => `
            <div style="background: #ffffff; border: 1px solid #e5e7eb; border-radius: 12px; padding: 16px; display: flex; flex-direction: column;">
              <img src="${p.image}" alt="${escapeHtml(p.name)}" style="width: 100%; height: 220px; object-fit: contain; margin-bottom: 12px;" loading="lazy">
              <h3 style="font-size: 1.05rem; font-weight: 700; color: #111827; margin-bottom: 6px;">${escapeHtml(p.name)}</h3>
              <p style="font-size: 0.88rem; color: #6b7280; flex-grow: 1;">${escapeHtml(p.tag || '')}</p>
              <div style="margin-top: 12px; font-weight: 800; color: #15803d; font-size: 1.1rem;">${productPrices[p.id]?.price ? formatVnd(productPrices[p.id].price) : 'Liên hệ'}</div>
              <a href="/san-pham/${PRODUCT_SLUGS[p.id] || p.id}" style="margin-top: 12px; display: block; text-align: center; background: #f3f4f6; color: #111827; padding: 8px 16px; border-radius: 6px; text-decoration: none; font-weight: 600; font-size: 0.9rem;">Xem chi tiết</a>
            </div>
          `).join('')}
        </div>
      </div>
    </section>
    `;

    const res = renderPage({
      relativeUrl: `thuong-hieu/${slug}`,
      title,
      description,
      canonicalUrl,
      ogImage,
      ogType: 'website',
      jsonLd,
      mainContent
    });

    sampleBrandPages.push(res);
  }

  // =========================================================================
  // 3. Pre-render Blog Pages (/blog/[slug])
  // =========================================================================
  console.log(`Pre-rendering ${blogPosts.length} blog posts...`);
  const sampleBlogPages = [];

  for (const post of blogPosts) {
    const slug = post.slug;
    const title = `${post.title} | Blog beVIBE`;
    let description = (post.excerpt || post.desc || post.title).replace(/\s+/g, ' ').trim();
    if (description.length > 160) description = description.slice(0, 157) + '...';
    if (description.length < 140) description += ' Cùng beVIBE cập nhật cẩm nang chăm sóc da chuẩn chuyên gia da liễu Hàn Quốc.';

    const canonicalUrl = `${DOMAIN}/blog/${encodeURIComponent(slug)}`;
    const ogImage = post.image || '/assets/images/hero.jpg';

    const jsonLd = {
      '@context': 'https://schema.org',
      '@type': 'BlogPosting',
      headline: post.title,
      url: canonicalUrl,
      image: [ogImage.startsWith('http') ? ogImage : `${DOMAIN}${ogImage}`],
      datePublished: post.date || '2026-01-01',
      author: {
        '@type': 'Organization',
        name: 'beVIBE'
      },
      publisher: {
        '@type': 'Organization',
        name: 'beVIBE',
        logo: {
          '@type': 'ImageObject',
          url: `${DOMAIN}/assets/images/logo.png`
        }
      },
      description
    };

    const mainContent = `
    <!-- Pre-rendered Blog Post View: Contains exact H1, published info, lead, body -->
    <article class="blog-article-prerender" style="padding: 48px 0;">
      <div class="container" style="max-width: 860px; margin: 0 auto; padding: 0 20px;">
        <nav class="breadcrumb" style="font-size: 0.88rem; color: #6b7280; margin-bottom: 16px;">
          <a href="/" style="color: #4b5563; text-decoration: none;">Trang chủ</a> / 
          <a href="/blog" style="color: #4b5563; text-decoration: none;">Blog</a> / 
          <strong style="color: #111827;">${escapeHtml(post.title)}</strong>
        </nav>
        <div style="font-size: 0.88rem; font-weight: 700; text-transform: uppercase; color: #3d6312; letter-spacing: 0.05em; margin-bottom: 8px;">
          ${escapeHtml(post.category || 'KIẾN THỨC CHĂM SÓC DA')}
        </div>
        <h1 style="font-size: 2.25rem; font-weight: 800; color: #111827; margin: 0 0 16px; line-height: 1.3;">
          ${escapeHtml(post.title)}
        </h1>
        <div style="font-size: 0.92rem; color: #6b7280; margin-bottom: 24px; padding-bottom: 16px; border-bottom: 1px solid #f3f4f6;">
          Ngày đăng: ${escapeHtml(post.date || '2026-01-01')} · Tác giả: Chuyên gia Da liễu beVIBE
        </div>
        ${post.image ? `<img src="${post.image}" alt="${escapeHtml(post.title)}" style="width: 100%; max-height: 440px; object-fit: cover; border-radius: 12px; margin-bottom: 24px;" fetchpriority="high">` : ''}
        <div style="font-size: 1.15rem; color: #374151; font-weight: 500; line-height: 1.7; margin-bottom: 24px; padding-left: 16px; border-left: 4px solid #3d6312;">
          ${escapeHtml(post.excerpt || post.desc || description)}
        </div>
        <div style="font-size: 1.05rem; color: #374151; line-height: 1.8;">
          ${post.content || `<p>${escapeHtml(post.desc || description)}</p>`}
        </div>
      </div>
    </article>
    `;

    const res = renderPage({
      relativeUrl: `blog/${slug}`,
      title,
      description,
      canonicalUrl,
      ogImage,
      ogType: 'article',
      jsonLd,
      mainContent
    });

    if (sampleBlogPages.length < 2) {
      sampleBlogPages.push(res);
    }
  }

  // =========================================================================
  // 4. Pre-render Core Static Pages
  // =========================================================================
  const corePages = [
    {
      path: 'san-pham',
      title: 'Danh mục mỹ phẩm Hàn Quốc chính hãng | beVIBE',
      description: 'Khám phá bộ sưu tập mỹ phẩm Hàn Quốc chính ngạch tại beVIBE: serum, kem dưỡng, toner, mặt nạ chuẩn CGMP phục hồi và tái tạo da. Giao nhanh toàn quốc.',
      h1: 'Danh mục mỹ phẩm Hàn Quốc chính hãng beVIBE'
    },
    {
      path: 'thuc-pham-chuc-nang',
      title: 'Thực phẩm chức năng Hàn Quốc chính hãng | beVIBE',
      description: 'Thực phẩm chức năng cao cấp nội địa Hàn Quốc tại beVIBE: hồng sâm 6 năm tuổi, viên bổ khớp, nước giảm cân, cung thần hoàn bồi bổ sức khỏe toàn diện.',
      h1: 'Thực phẩm bảo vệ sức khỏe & TPCN Hàn Quốc chính hãng'
    },
    {
      path: 'thuong-hieu',
      title: 'Thương hiệu mỹ phẩm phân phối độc quyền | beVIBE',
      description: 'beVIBE là đại diện phân phối độc quyền các thương hiệu mỹ phẩm thẩm mỹ hàng đầu Hàn Quốc: Dr. BARGO, NEURADERM, SMIB. Cam kết 100% chính hãng.',
      h1: 'Thương hiệu mỹ phẩm Hàn Quốc phân phối độc quyền'
    },
    {
      path: 've-bevibe',
      title: 'Về beVIBE – Kết nối tinh hoa mỹ phẩm Hàn Quốc',
      description: 'beVIBE - Đơn vị tiên phong kết nối giải pháp làm đẹp chuẩn viện da liễu Hàn Quốc và giải pháp R&D, gia công sản xuất OEM/ODM thương hiệu riêng chuẩn CGMP.',
      h1: 'Về beVIBE – Kết nối tinh hoa sắc đẹp Hàn Quốc & Việt Nam'
    },
    {
      path: 'gioi-thieu-cong-ty',
      title: 'Giới thiệu Công ty TNHH beVIBE Việt Nam',
      description: 'Tìm hiểu về sứ mệnh, tầm nhìn và giá trị cốt lõi của beVIBE - nhà phân phối độc quyền mỹ phẩm cao cấp và thực phẩm bảo vệ sức khỏe chuẩn Hàn Quốc.',
      h1: 'Giới thiệu Công ty TNHH beVIBE Việt Nam'
    },
    {
      path: 'nguoi-lanh-dao',
      title: 'Đội ngũ lãnh đạo & Chuyên gia cố vấn | beVIBE',
      description: 'Gặp gỡ ban điều hành và các chuyên gia da liễu, cố vấn sắc đẹp hàng đầu tại beVIBE, cam kết mang đến giá trị đích thực và làn da khỏe đẹp cho người Việt.',
      h1: 'Đội ngũ lãnh đạo & Chuyên gia cố vấn beVIBE'
    },
    {
      path: 'blog',
      title: 'Blog làm đẹp & Kiến thức chăm sóc da chuẩn Hàn Quốc | beVIBE',
      description: 'Cập nhật xu hướng skincare chuẩn da liễu Hàn Quốc, cẩm nang phục hồi da, ngăn ngừa lão hóa và hướng dẫn chăm sóc tóc chuyên sâu từ chuyên gia beVIBE.',
      h1: 'Blog làm đẹp & Kiến thức chăm sóc da chuẩn Hàn Quốc'
    },
    {
      path: 'lien-he',
      title: 'Liên hệ hợp tác phân phối & Đại lý | beVIBE',
      description: 'Liên hệ beVIBE để nhận chính sách đại lý, spa, thẩm mỹ viện với chiết khấu hấp dẫn và hỗ trợ đào tạo bài bản. Hotline đối tác: 033 828 2112.',
      h1: 'Liên hệ hợp tác phân phối độc quyền & Chính sách đại lý'
    }
  ];

  console.log(`Pre-rendering ${corePages.length} core static pages...`);
  const sampleCorePages = [];
  for (const page of corePages) {
    const mainContent = `
    <!-- Pre-rendered Static Page View -->
    <section class="static-page-prerender" style="padding: 48px 0; background: #fafafa; border-bottom: 1px solid #f3f4f6;">
      <div class="container" style="max-width: 1200px; margin: 0 auto; padding: 0 20px;">
        <nav class="breadcrumb" style="font-size: 0.88rem; color: #6b7280; margin-bottom: 16px;">
          <a href="/" style="color: #4b5563; text-decoration: none;">Trang chủ</a> / 
          <strong style="color: #111827;">${escapeHtml(page.h1)}</strong>
        </nav>
        <h1 style="font-size: 2.25rem; font-weight: 800; color: #111827; margin-bottom: 14px; line-height: 1.25;">
          ${escapeHtml(page.h1)}
        </h1>
        <p style="font-size: 1.1rem; color: #4b5563; max-width: 820px; line-height: 1.7;">
          ${escapeHtml(page.description)}
        </p>
      </div>
    </section>
    `;

    const res = renderPage({
      relativeUrl: page.path,
      title: page.title,
      description: page.description,
      canonicalUrl: `${DOMAIN}/${page.path}`,
      ogImage: '/assets/images/hero.jpg',
      ogType: 'website',
      mainContent
    });
    sampleCorePages.push(res);
  }

  console.log(`\n✓ SSG Prerendering complete! Total ${generatedCount} static HTML pages generated.`);

  // Write a summary log file for verification
  const summary = {
    totalGenerated: generatedCount,
    sampleProducts: sampleProductPages,
    sampleBrands: sampleBrandPages,
    sampleBlogs: sampleBlogPages,
    sampleCore: sampleCorePages
  };

  fs.writeFileSync(path.join(distDir, 'prerender-summary.json'), JSON.stringify(summary, null, 2), 'utf8');
}

main().catch(err => {
  console.error('Prerender error:', err);
  process.exit(1);
});
