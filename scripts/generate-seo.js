#!/usr/bin/env node
/* ============================================================
   STATIC SEO GENERATOR — zero dependencies (Node.js built-ins).
   Reads assets/memes-data.js and generates:
     1. template/<slug>.html (static SEO + OG + VideoObject pages)
     2. sitemap.xml (homepage, categories, tag filters, templates)
     3. robots.txt (crawlable, pointing to tamilmemes.co.in sitemap)

   Run after adding/updating memes:
     node scripts/generate-seo.js
   ============================================================ */
'use strict';

var fs = require('fs');
var path = require('path');
var TMSeo = require('../assets/meme-seo.js');

var ROOT = path.resolve(__dirname, '..');
var DATA_PATH = path.join(ROOT, 'assets', 'memes-data.js');
var TEMPLATE_DIR = path.join(ROOT, 'template');
var SITEMAP_PATH = path.join(ROOT, 'sitemap.xml');
var ROBOTS_PATH = path.join(ROOT, 'robots.txt');
var SITE = TMSeo.SITE_ORIGIN; // https://tamilmemes.co.in
var TODAY = new Date().toISOString().slice(0, 10);

var WA_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/></svg>';
var COPY_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 01-2-2V4a2 2 0 012-2h9a2 2 0 012 2v1"/></svg>';

function escHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function escXml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function safeJsonLd(obj) {
  return JSON.stringify(obj).replace(/</g, '\\u003c');
}

function loadMemes() {
  var code = fs.readFileSync(DATA_PATH, 'utf8');
  var win = {};
  new Function('window', code)(win);
  return Array.isArray(win.MEMES) ? win.MEMES : [];
}

function assignUniqueSlugs(memes) {
  var used = Object.create(null);
  return memes.map(function (m) {
    var base = TMSeo.slugify(m.title || m.id);
    var slug = base;
    if (used[slug]) {
      slug = base + '-' + String(m.id || 'item').toLowerCase().replace(/[^a-z0-9]+/g, '');
    }
    used[slug] = true;
    return Object.assign({}, m, { slug: slug });
  });
}

function getRelatedMemes(meme, all) {
  var memeTags = (meme.tags || []).map(function (t) { return String(t || '').toLowerCase(); }).filter(Boolean);
  var memeCats = (meme.categories || []).map(function (c) { return String(c || '').toLowerCase(); }).filter(Boolean);

  var scored = [];
  for (var i = 0; i < all.length; i++) {
    var cand = all[i];
    if (cand.id === meme.id) continue;
    var score = 0;
    var cTags = (cand.tags || []).map(function (t) { return String(t || '').toLowerCase(); });
    var cCats = (cand.categories || []).map(function (c) { return String(c || '').toLowerCase(); });
    for (var j = 0; j < memeTags.length; j++) {
      if (cTags.indexOf(memeTags[j]) !== -1) score += 3;
    }
    for (var k = 0; k < memeCats.length; k++) {
      if (cCats.indexOf(memeCats[k]) !== -1) score += 1;
    }
    if (cand.trending) score += 0.5;
    if (score > 0) scored.push({ meme: cand, score: score });
  }
  scored.sort(function (a, b) { return b.score - a.score; });
  return scored.slice(0, 4).map(function (x) { return x.meme; });
}

function renderTemplatePage(meme, all) {
  var title = TMSeo.formatTemplateTitle(meme);
  var desc = TMSeo.formatTemplateDescription(meme);
  var url = TMSeo.getTemplateUrl(meme);
  var thumb = TMSeo.getThumbnailUrl(meme);
  var alt = TMSeo.formatThumbnailAlt(meme);
  var label = TMSeo.getCategoryActorLabel(meme);
  var cat = TMSeo.getPrimaryCategory(meme);
  var catHref = TMSeo.getCategoryPageHref(meme);
  var cleanSrc = TMSeo.cleanUrl(meme.src);
  var cleanHref = TMSeo.cleanUrl(meme.href);
  var waText = encodeURIComponent(TMSeo.getWhatsAppShareText(meme.title, url));
  var schema = TMSeo.buildVideoObjectSchema(meme);
  var aboutText = String(meme.about || '').trim();
  var fullDesc = aboutText ? (aboutText + ' ' + desc) : desc;

  var tagsHtml = '';
  if (meme.tags && meme.tags.length) {
    tagsHtml = '<div class="card-tags template-detail-tags">' +
      meme.tags.filter(function (t) { return String(t || '').trim(); }).map(function (t) {
        return '<a class="tag-chip" href="/index.html?tag=' + encodeURIComponent(t) + '">#' + escHtml(t) + '</a>';
      }).join('') +
      '</div>';
  }

  var related = getRelatedMemes(meme, all);
  var relatedHtml = '';
  if (related.length) {
    relatedHtml =
      '<section class="related-section" aria-labelledby="related-heading">' +
        '<h2 class="section-label" id="related-heading">Related Templates</h2>' +
        '<div class="results">' +
          related.map(function (rm) {
            var rPath = TMSeo.getTemplatePath(rm);
            var rThumb = TMSeo.getThumbnailUrl(rm);
            var rAlt = TMSeo.formatThumbnailAlt(rm);
            return '<div class="o">' +
              '<a class="card-thumb-link" href="' + escHtml(rPath) + '">' +
                '<div class="video-poster">' +
                  '<img class="video-thumbnail" src="' + escHtml(rThumb) + '" alt="' + escHtml(rAlt) + '" loading="lazy" decoding="async">' +
                '</div>' +
              '</a>' +
              '<h3><a href="' + escHtml(rPath) + '">' + escHtml(rm.title) + '</a></h3>' +
            '</div>';
          }).join('') +
        '</div>' +
      '</section>';
  }

  return '<!DOCTYPE html>\n' +
'<html lang="en">\n' +
'<head>\n' +
'<meta charset="UTF-8">\n' +
'<title>' + escHtml(title) + '</title>\n' +
'<meta name="viewport" content="width=device-width,initial-scale=1.0,maximum-scale=1.0,user-scalable=0">\n' +
'<meta name="description" content="' + escHtml(desc) + '">\n' +
'<link rel="canonical" href="' + escHtml(url) + '">\n' +
'<meta property="og:title" content="' + escHtml(title) + '">\n' +
'<meta property="og:description" content="' + escHtml(desc) + '">\n' +
'<meta property="og:image" content="' + escHtml(thumb) + '">\n' +
'<meta property="og:url" content="' + escHtml(url) + '">\n' +
'<meta property="og:type" content="video.other">\n' +
'<meta property="og:site_name" content="TamilMemes">\n' +
'<meta name="twitter:card" content="summary_large_image">\n' +
'<meta name="twitter:title" content="' + escHtml(title) + '">\n' +
'<meta name="twitter:description" content="' + escHtml(desc) + '">\n' +
'<meta name="twitter:image" content="' + escHtml(thumb) + '">\n' +
'<link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png">\n' +
'<link rel="icon" type="image/png" sizes="32x32" href="/favicon-32x32.png">\n' +
'<link rel="icon" type="image/png" sizes="16x16" href="/favicon-16x16.png">\n' +
'<link rel="manifest" href="/site.webmanifest">\n' +
'<link rel="stylesheet" href="/assets/style.css">\n' +
'<script type="application/ld+json" id="tm-video-schema">' + safeJsonLd(schema) + '</script>\n' +
'</head>\n' +
'<body data-template-page="true">\n\n' +
'<div class="overlay" id="overlay" data-action="close-sidebar"></div>\n' +
'<div class="sidebar" id="sidebar">\n' +
'  <a href="/index.html"><span class="icon"></span> Home</a>\n' +
'  <a href="/vadivel.html"><span class="icon"></span> Vadivelu Memes</a>\n' +
'  <a href="/youtuber.html"><span class="icon"></span> Youtuber Memes</a>\n' +
'  <a href="/abroad.html"><span class="icon"></span> Abroad Movies</a>\n' +
'  <a href="/tamil.html"><span class="icon"></span> Tamil Movies</a>\n' +
'  <a href="/quotes.html"><span class="icon"></span> Tamil Quotes</a>\n' +
'  <a href="/about.html"><span class="icon"></span> About Us</a>\n' +
'</div>\n\n' +
'<header>\n' +
'  <button class="menu-btn" type="button" data-action="toggle-sidebar">&#9776;</button>\n' +
'  <a class="logo-area" href="/index.html">\n' +
'    <div class="logo-icon"><img src="/favicon.ico" alt="TamilMemes logo" class="logo-img" width="36" height="36"></div>\n' +
'    <span class="logo-text">Tamil Memes</span>\n' +
'  </a>\n' +
'  <div class="search-container">\n' +
'    <div class="search-box">\n' +
'      <input type="text" id="searchInput" placeholder="Search memes...">\n' +
'      <button type="button">Search</button>\n' +
'    </div>\n' +
'  </div>\n' +
'</header>\n\n' +
'<div class="announce">Free HD Tamil Meme Template &mdash; No Watermark, No Signup Required!</div>\n\n' +
'<main>\n' +
'  <nav class="breadcrumb" aria-label="Breadcrumb">\n' +
'    <a href="/index.html">Home</a> &rsaquo; <a href="' + escHtml(catHref) + '">' + escHtml(cat.label) + '</a> &rsaquo; <span>' + escHtml(meme.title) + '</span>\n' +
'  </nav>\n\n' +
'  <article class="template-detail o" data-id="' + escHtml(meme.id) + '">\n' +
'    <div class="video-poster template-detail-poster">\n' +
'      <img class="video-thumbnail" src="' + escHtml(thumb) + '" alt="' + escHtml(alt) + '" loading="eager" decoding="async">\n' +
'      <button type="button" class="video-play" id="tplPlayBtn" data-src="' + escHtml(cleanSrc) + '" data-title="' + escHtml(meme.title) + '">&#9654; Play Preview</button>\n' +
'    </div>\n' +
'    <div class="template-detail-body">\n' +
'      <h1>' + escHtml(meme.title) + '</h1>\n' +
'      <p class="template-detail-meta">' + escHtml(label) + ' &middot; Free HD Download &middot; No Watermark</p>\n' +
'      <h2 class="template-subhead">About This Template</h2>\n' +
'      <p class="template-detail-desc">' + escHtml(fullDesc) + '</p>\n' +
'      ' + tagsHtml + '\n' +
'      <div class="card-share-row template-detail-share">\n' +
'        <a class="btn-wa" href="https://wa.me/?text=' + escHtml(waText) + '" target="_blank" rel="noopener noreferrer">' + WA_SVG + ' WhatsApp</a>\n' +
'        <button type="button" class="btn-copy" id="tplCopyBtn" data-url="' + escHtml(url) + '">' + COPY_SVG + ' Copy Link</button>\n' +
'      </div>\n' +
'      <a href="' + escHtml(cleanHref) + '" download>\n' +
'        <button type="button" class="down">&#11015; Download HD Template</button>\n' +
'      </a>\n' +
'    </div>\n' +
'  </article>\n\n' +
'  ' + relatedHtml + '\n\n' +
'  <div class="para">\n' +
'    <p><strong>Disclaimer:</strong> Copyright Disclaimer under Section 107 of the Copyright Act 1976, allowance is made for &quot;fair use&quot; for purposes such as criticism, commentary, news reporting, teaching, scholarship, and research. To request removal of any clip, email <mark>admin@tamilmemes.co.in</mark>.</p>\n' +
'  </div>\n' +
'</main>\n\n' +
'<footer>\n' +
'  <div class="footer-links">\n' +
'    <a href="/index.html">Home</a>\n' +
'    <span class="footer-sep">&middot;</span>\n' +
'    <a href="/about.html">About</a>\n' +
'    <span class="footer-sep">&middot;</span>\n' +
'    <a href="/privacy.html">Privacy Policy</a>\n' +
'    <span class="footer-sep">&middot;</span>\n' +
'    <a href="mailto:admin@tamilmemes.co.in">Contact</a>\n' +
'  </div>\n' +
'  <p>&copy; 2026 TamilMemes.co.in &middot; Free Tamil Meme Templates &middot; Contact <a href="mailto:admin@tamilmemes.co.in">admin@tamilmemes.co.in</a>.</p>\n' +
'</footer>\n\n' +
'<script src="/assets/site-ui.js" defer></script>\n' +
'<script src="/assets/download-gate.js" defer></script>\n' +
'<script>\n' +
'(function(){\n' +
'  var p=document.getElementById("tplPlayBtn");\n' +
'  if(p)p.addEventListener("click",function(){\n' +
'    var src=p.dataset.src||"";\n' +
'    src=/([?&])autoplay=[^&]*/.test(src)?src.replace(/([?&])autoplay=[^&]*/,"$1autoplay=1"):src+((src.indexOf("?")===-1?"?":"&")+"autoplay=1");\n' +
'    var f=document.createElement("iframe");\n' +
'    f.className="video";f.title=p.dataset.title||"Meme video";\n' +
'    f.allow="autoplay; fullscreen; picture-in-picture";f.src=src;\n' +
'    var box=p.closest(".video-poster");if(box&&box.parentNode)box.parentNode.replaceChild(f,box);\n' +
'  });\n' +
'  var c=document.getElementById("tplCopyBtn");\n' +
'  if(c)c.addEventListener("click",function(){\n' +
'    var u=c.dataset.url||location.href;\n' +
'    navigator.clipboard.writeText(u).then(function(){\n' +
'      c.classList.add("copied");var orig=c.innerHTML;c.textContent="Copied!";\n' +
'      setTimeout(function(){c.classList.remove("copied");c.innerHTML=orig;},2000);\n' +
'    }).catch(function(){});\n' +
'  });\n' +
'  var s=document.getElementById("searchInput"),sb=document.querySelector(".search-box button");\n' +
'  function go(){var q=s?s.value.trim():"";if(q)location.href="/index.html?q="+encodeURIComponent(q);}\n' +
'  if(sb)sb.addEventListener("click",go);\n' +
'  if(s)s.addEventListener("keydown",function(e){if(e.key==="Enter")go();});\n' +
'})();\n' +
'</script>\n' +
'</body>\n' +
'</html>\n';
}

function buildSitemap(memes) {
  var entries = [];
  function addUrl(loc, changefreq, priority, lastmod) {
    entries.push(
      '  <url>\n' +
      '    <loc>' + escXml(loc) + '</loc>\n' +
      '    <lastmod>' + (lastmod || TODAY) + '</lastmod>\n' +
      '    <changefreq>' + changefreq + '</changefreq>\n' +
      '    <priority>' + priority + '</priority>\n' +
      '  </url>'
    );
  }

  // Homepage
  addUrl(SITE + '/', 'daily', '1.0');

  // Category & static pages
  addUrl(SITE + '/vadivel.html', 'weekly', '0.9');
  addUrl(SITE + '/youtuber.html', 'weekly', '0.9');
  addUrl(SITE + '/tamil.html', 'weekly', '0.9');
  addUrl(SITE + '/abroad.html', 'weekly', '0.8');
  addUrl(SITE + '/quotes.html', 'weekly', '0.9');
  addUrl(SITE + '/about.html', 'monthly', '0.5');
  addUrl(SITE + '/privacy.html', 'monthly', '0.4');

  // Popular tag / actor category filter URLs
  var tagCounts = Object.create(null);
  memes.forEach(function (m) {
    (m.tags || []).forEach(function (raw) {
      var t = String(raw || '').trim().toLowerCase();
      if (!t || t === 'badword') return;
      tagCounts[t] = (tagCounts[t] || 0) + 1;
    });
  });
  var topTags = Object.keys(tagCounts)
    .filter(function (t) { return tagCounts[t] >= 2; })
    .sort(function (a, b) { return tagCounts[b] - tagCounts[a]; })
    .slice(0, 25);
  topTags.forEach(function (tag) {
    addUrl(SITE + '/?tag=' + encodeURIComponent(tag), 'weekly', '0.7');
  });

  // Individual template pages
  memes.forEach(function (m) {
    var lm = TMSeo.getUploadDate(m).slice(0, 10);
    addUrl(TMSeo.getTemplateUrl(m), 'monthly', m.trending ? '0.9' : '0.8', lm);
  });

  return '<?xml version="1.0" encoding="UTF-8"?>\n' +
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
    entries.join('\n') + '\n' +
    '</urlset>\n';
}

function buildRobots() {
  return '# robots.txt for tamilmemes.co.in\n\n' +
    'User-agent: Googlebot\n' +
    'Allow: /\n\n' +
    'User-agent: Bingbot\n' +
    'Allow: /\n\n' +
    'User-agent: *\n' +
    'Allow: /\n' +
    'Disallow: /admin.html\n' +
    'Disallow: /thank-you.html\n' +
    'Disallow: /feedback.html\n\n' +
    'Sitemap: ' + SITE + '/sitemap.xml\n';
}

function main() {
  var rawMemes = loadMemes();
  var memes = assignUniqueSlugs(rawMemes);

  if (!fs.existsSync(TEMPLATE_DIR)) {
    fs.mkdirSync(TEMPLATE_DIR, { recursive: true });
  }

  var keepFiles = Object.create(null);
  memes.forEach(function (m) {
    var filename = m.slug + '.html';
    keepFiles[filename] = true;
    var outPath = path.join(TEMPLATE_DIR, filename);
    fs.writeFileSync(outPath, renderTemplatePage(m, memes), 'utf8');
  });

  // Remove stale template pages if any meme was deleted/renamed
  var existing = fs.readdirSync(TEMPLATE_DIR);
  var removed = 0;
  existing.forEach(function (file) {
    if (file.endsWith('.html') && !keepFiles[file]) {
      fs.unlinkSync(path.join(TEMPLATE_DIR, file));
      removed++;
    }
  });

  var sitemap = buildSitemap(memes);
  fs.writeFileSync(SITEMAP_PATH, sitemap, 'utf8');

  var robots = buildRobots();
  fs.writeFileSync(ROBOTS_PATH, robots, 'utf8');

  var urlCount = (sitemap.match(/<url>/g) || []).length;
  console.log('Generated ' + memes.length + ' template pages in /template/ (removed ' + removed + ' stale).');
  console.log('Generated sitemap.xml with ' + urlCount + ' URLs.');
  console.log('Generated robots.txt pointing to ' + SITE + '/sitemap.xml');
}

main();
