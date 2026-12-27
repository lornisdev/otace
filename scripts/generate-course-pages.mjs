import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const DIST = path.join(ROOT, 'dist');
const SITE = 'https://otace-ten.vercel.app';
const catalogPath = path.join(DIST, 'catalogo.html');
if (!fs.existsSync(catalogPath)) {
  console.error('No se encontró dist/catalogo.html. Ejecuta primero vite build.');
  process.exit(1);
}
const template = fs.readFileSync(catalogPath, 'utf8');
const pagesDir = path.join(DIST, 'cursos');
fs.mkdirSync(pagesDir, { recursive: true });

function stripTags(value) {
  return value
    .replace(/<[^>]+>/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/\s+/g, ' ')
    .trim();
}
function escapeHtml(value) {
  return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
function escapeXml(value) {
  return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&apos;');
}

const articleRe = /<article\b[^>]*\bid="([^"]+)"[^>]*>[\s\S]*?<\/article>/g;
const articles = [...template.matchAll(articleRe)].filter((m) => /class="[^"]*catalog-course/.test(m[0]));
if (!articles.length) {
  console.error('No se encontraron fichas de curso en el catálogo compilado.');
  process.exit(1);
}

const entries = [];
for (const match of articles) {
  const full = match[0];
  const id = match[1];
  const titleMatch = full.match(/<h3 class="program-title">([\s\S]*?)<\/h3>/);
  const title = stripTags(titleMatch?.[1] || id);
  const purposeMatch = full.match(/<p class="catalog-course-purpose">([\s\S]*?)<\/p>/);
  const description = stripTags(purposeMatch?.[1] || title);
  const canonical = `${SITE}/cursos/${id}.html`;
  const courseLd = {
    '@context': 'https://schema.org',
    '@type': 'Course',
    name: title,
    description,
    url: canonical,
    provider: { '@type': 'Organization', name: 'OTACE CA', url: SITE },
  };

  let article = full;
  article = article.replace(/\s*<label class="catalog-interest">[\s\S]*?<\/label>/g, '');
  article = article.replace(/\s*<p class="catalog-course-page-link">[\s\S]*?<\/p>/g, '');
  article = article.replace(/<h3 class="program-title">([\s\S]*?)<\/h3>/, '<h1 class="program-title">$1</h1>');
  article = article.replace(/<details\b[^>]*>/, '<div class="course-page-content">');
  article = article.replace(/<summary>[\s\S]*?<\/summary>/, '');
  article = article.replace(/<\/details>/, '</div>');

  let page = template;
  page = page.replace(/<title>[\s\S]*?<\/title>/, `<title>${escapeHtml(title)} | OTACE CA</title>`);
  page = page.replace(/<meta content="[^"]*" name="description"\/>/, `<meta content="${escapeHtml(description)}" name="description"/>`);
  page = page.replace(/<link href="[^"]*" rel="canonical"\/>/, `<link href="${canonical}" rel="canonical"/>`);
  page = page.replace(/<meta content="[^"]*" property="og:title"\/>/, `<meta content="${escapeHtml(title)} | OTACE CA" property="og:title"/>`);
  page = page.replace(/<meta content="[^"]*" property="og:description"\/>/, `<meta content="${escapeHtml(description)}" property="og:description"/>`);
  page = page.replace(/<meta content="[^"]*" property="og:url"\/>/, `<meta content="${canonical}" property="og:url"/>`);
  page = page.replace(/<meta content="[^"]*" name="twitter:title"\/>/, `<meta content="${escapeHtml(title)} | OTACE CA" name="twitter:title"/>`);
  page = page.replace(/<meta content="[^"]*" name="twitter:description"\/>/, `<meta content="${escapeHtml(description)}" name="twitter:description"/>`);
  page = page.replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>/, `<script type="application/ld+json">${JSON.stringify(courseLd).replace(/<\//g, '<\\/')}</script>`);

  // The page lives one directory deep, so relative catalog/header links need ../.
  page = page.replace(/href="\.\//g, 'href="../').replace(/src="\.\//g, 'src="../');
  page = page.replace(/(<nav aria-label="Navegación del catálogo" class="catalog-nav">[\s\S]*?<\/nav>)/, (nav) => nav.replace(/href="#/g, 'href="../catalogo.html#'));
  page = page.replace(/<main class="catalog-main" id="contenido">[\s\S]*?<\/main>/, `<main class="catalog-main" id="contenido">
<section class="catalog-section course-page">
  <p class="catalog-kicker"><a class="course-page-back" href="../catalogo.html">← Volver al catálogo</a></p>
  <div class="catalog-course-list">
${article}
  </div>
  <div class="course-page-actions">
    <a class="course-page-action-primary" href="../index.html#formulario">Solicitar información</a>
    <a class="course-page-action" download="Catalogo_OTACE_CA_2026-2027.pdf" href="../assets/catalogo/catalogo-otace-ca-2026-2027.pdf">Descargar PDF</a>
    <a class="course-page-action" href="../catalogo.html#${id}">Ver ficha en el catálogo</a>
  </div>
</section>
</main>`);
  fs.writeFileSync(path.join(pagesDir, `${id}.html`), page, 'utf8');
  entries.push({ id, title, canonical });
}
console.log(`Generadas ${entries.length} páginas de curso en dist/cursos.`);

// Keep the deployed sitemap in sync with the generated pages.
const sitemapPath = path.join(DIST, 'sitemap.xml');
if (fs.existsSync(sitemapPath)) {
  let sitemap = fs.readFileSync(sitemapPath, 'utf8');
  const additions = entries
    .filter(({ canonical }) => !sitemap.includes(canonical))
    .map(({ canonical }) => `  <url>\n    <loc>${escapeXml(canonical)}</loc>\n    <lastmod>2026-12-27</lastmod>\n    <changefreq>monthly</changefreq>\n    <priority>0.7</priority>\n  </url>`)
    .join('\n');
  if (additions) {
    sitemap = sitemap.replace('</urlset>', `${additions}\n</urlset>`);
    fs.writeFileSync(sitemapPath, sitemap, 'utf8');
  }
}

// Write a small machine-readable index for maintenance and tests.
fs.writeFileSync(path.join(pagesDir, 'index.json'), JSON.stringify(entries, null, 2), 'utf8');
