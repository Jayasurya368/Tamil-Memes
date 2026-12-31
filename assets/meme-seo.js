/* ============================================================
   MEME SEO — shared lightweight SEO & structured-data helpers.
   Works in both browser (window.TMSeo) and Node.js (module.exports)
   so static generation and runtime rendering stay 100% consistent.
   ============================================================ */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.TMSeo = factory();
  }
})(typeof window !== 'undefined' ? window : globalThis, function () {
  'use strict';

  var SITE_ORIGIN = 'https://tamilmemes.co.in';
  var DEFAULT_THUMBNAIL = SITE_ORIGIN + '/assets/dc-poster.webp';
  var DEFAULT_UPLOAD_DATE = '2026-06-01T00:00:00+05:30';

  var CATEGORY_LABELS = {
    vadivel: 'Vadivelu',
    vadivelu: 'Vadivelu',
    youtuber: 'Tamil YouTuber',
    abroad: 'Abroad Movie',
    tamil: 'Tamil Movie',
    badword: 'Tamil Comedy'
  };

  var TAG_LABELS = {
    sk: 'Sivakarthikeyan',
    vadivel: 'Vadivelu',
    vadivelu: 'Vadivelu',
    str: 'STR Silambarasan',
    santa: 'Santhanam',
    santhanam: 'Santhanam',
    rajini: 'Rajini',
    'super star': 'Rajini',
    superstar: 'Rajini',
    suriya: 'Suriya',
    surya: 'Suriya',
    vijay: 'Vijay',
    dhanush: 'Dhanush',
    karthi: 'Karthi',
    soori: 'Soori',
    'kamal hasan': 'Kamal Haasan',
    ulaganayagan: 'Kamal Haasan',
    paridhabangal: 'Parithabangal',
    parithabangal: 'Parithabangal',
    jk: 'JK Tamil',
    vip: 'VIP',
    okok: 'OKOK',
    gta: 'GTA',
    'breking bad': 'Breaking Bad',
    'dulquer salman': 'Dulquer Salmaan',
    'kaathu karupuu kalai': 'Kaathu Karuppu Kalai',
    'kaathadiclub': 'Kaathadi Club'
  };

  function cleanUrl(src) {
    return String(src || '').replace(/&amp;/g, '&').trim();
  }

  function titleCase(str) {
    return String(str || '')
      .trim()
      .split(/\s+/)
      .filter(Boolean)
      .map(function (word) {
        if (word.length <= 2 && /^[A-Za-z]+$/.test(word)) return word.toUpperCase();
        return word.charAt(0).toUpperCase() + word.slice(1).toLowerCase();
      })
      .join(' ');
  }

  function slugify(title) {
    return String(title || '')
      .toLowerCase()
      .replace(/&/g, ' and ')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 80) || 'tamil-meme-template';
  }

  function getTemplateSlug(meme) {
    if (!meme) return '';
    return meme.slug || slugify(meme.title || meme.id);
  }

  function getTemplatePath(meme) {
    return '/template/' + getTemplateSlug(meme);
  }

  function getTemplateUrl(meme) {
    return SITE_ORIGIN + getTemplatePath(meme);
  }

  function getPrimaryCategory(meme) {
    var cats = (meme && meme.categories) || [];
    for (var i = 0; i < cats.length; i++) {
      var key = String(cats[i] || '').trim().toLowerCase();
      if (key && CATEGORY_LABELS[key] && key !== 'badword') {
        return { key: key, label: CATEGORY_LABELS[key] };
      }
      if (key && key !== 'badword') {
        return { key: key, label: titleCase(key) };
      }
    }
    return { key: 'tamil', label: 'Tamil' };
  }

  function getCategoryActorLabel(meme) {
    if (!meme) return 'Tamil';
    var tags = (meme.tags || []).filter(function (t) { return String(t || '').trim(); });
    if (tags.length) {
      var rawTag = String(tags[0]).trim();
      var lowerTag = rawTag.toLowerCase();
      if (TAG_LABELS[lowerTag]) return TAG_LABELS[lowerTag];
      return titleCase(rawTag);
    }
    var cat = getPrimaryCategory(meme);
    return cat.label;
  }

  function getThumbnailUrl(meme) {
    if (!meme) return DEFAULT_THUMBNAIL;
    if (meme.thumbnail) return meme.thumbnail;

    var src = cleanUrl(meme.src);
    var vimeoMatch = src.match(/player\.vimeo\.com\/video\/(\d+)/);
    if (vimeoMatch) {
      return 'https://vumbnail.com/' + vimeoMatch[1] + '.jpg';
    }

    var cloudMatch = src.match(/player\.cloudinary\.com\/embed\/\?[^#]*public_id=([^&]+)/);
    var cloudNameMatch = src.match(/cloud_name=([^&]+)/);
    if (cloudMatch && cloudNameMatch) {
      var publicId = decodeURIComponent(cloudMatch[1]);
      var cloudName = decodeURIComponent(cloudNameMatch[1]);
      return 'https://res.cloudinary.com/' + cloudName + '/video/upload/so_0,w_640,c_fill/f_jpg/' + publicId + '.jpg';
    }

    return DEFAULT_THUMBNAIL;
  }

  function getUploadDate(meme) {
    if (meme && meme.uploadDate) return meme.uploadDate;
    var href = cleanUrl(meme && meme.href);
    var tsMatch = href.match(/\/v(\d{10})\//);
    if (tsMatch) {
      var ms = parseInt(tsMatch[1], 10) * 1000;
      if (!isNaN(ms)) {
        var d = new Date(ms);
        if (!isNaN(d.getTime()) && d.getUTCFullYear() >= 2020 && d.getUTCFullYear() <= 2030) {
          return d.toISOString().split('.')[0] + 'Z';
        }
      }
    }
    return DEFAULT_UPLOAD_DATE;
  }

  function formatTemplateTitle(meme) {
    var name = String((meme && meme.title) || 'Tamil Meme Template').trim();
    var label = getCategoryActorLabel(meme);
    return name + ' \u2013 ' + label + ' Tamil Meme Template HD Download | TamilMemes';
  }

  function formatTemplateDescription(meme) {
    var name = String((meme && meme.title) || 'Tamil Meme Template').trim();
    return 'Download ' + name + ' Tamil meme video template in HD without watermark. Browse 250+ free Vadivelu, Parithabangal, Plip Plip, SJ Surya, and Rajini meme templates on tamilmemes.co.in.';
  }

  function formatThumbnailAlt(meme) {
    var name = String((meme && meme.title) || 'Tamil Meme Template').trim();
    var label = getCategoryActorLabel(meme);
    return name + ' - ' + label + ' Tamil meme template thumbnail';
  }

  function getWhatsAppShareText(title, url) {
    var cleanTitle = String(title || 'Tamil Meme Template').trim();
    return 'Bro check this template: ' + cleanTitle + ' \u2013 Download HD here: ' + url;
  }

  function buildVideoObjectSchema(meme) {
    var name = String((meme && meme.title) || 'Tamil Meme Template').trim();
    var url = getTemplateUrl(meme);
    var embedUrl = cleanUrl(meme && meme.src);
    var contentUrl = cleanUrl(meme && meme.href);
    var schema = {
      '@context': 'https://schema.org',
      '@type': 'VideoObject',
      name: name,
      description: formatTemplateDescription(meme),
      thumbnailUrl: [getThumbnailUrl(meme)],
      uploadDate: getUploadDate(meme),
      url: url,
      publisher: {
        '@type': 'Organization',
        name: 'TamilMemes',
        url: SITE_ORIGIN + '/',
        logo: {
          '@type': 'ImageObject',
          url: SITE_ORIGIN + '/android-chrome-192x192.png'
        }
      }
    };
    if (contentUrl) schema.contentUrl = contentUrl;
    if (embedUrl) schema.embedUrl = embedUrl;
    return schema;
  }

  function getCategoryPageHref(meme) {
    var cat = getPrimaryCategory(meme);
    if (cat.key === 'vadivel' || cat.key === 'vadivelu') return '/vadivel.html';
    if (cat.key === 'youtuber') return '/youtuber.html';
    if (cat.key === 'abroad') return '/abroad.html';
    return '/tamil.html';
  }

  function setMeta(attrName, attrValue, content) {
    if (typeof document === 'undefined') return;
    var selector = 'meta[' + attrName + '="' + attrValue + '"]';
    var el = document.head.querySelector(selector);
    if (!el) {
      el = document.createElement('meta');
      el.setAttribute(attrName, attrValue);
      document.head.appendChild(el);
    }
    el.setAttribute('content', content);
  }

  function setCanonical(url) {
    if (typeof document === 'undefined') return;
    var el = document.head.querySelector('link[rel="canonical"]');
    if (!el) {
      el = document.createElement('link');
      el.setAttribute('rel', 'canonical');
      document.head.appendChild(el);
    }
    el.setAttribute('href', url);
  }

  function setJsonLd(id, data) {
    if (typeof document === 'undefined') return;
    var el = document.getElementById(id);
    if (!el) {
      el = document.createElement('script');
      el.type = 'application/ld+json';
      el.id = id;
      document.head.appendChild(el);
    }
    el.textContent = JSON.stringify(data);
  }

  function updateMetaForTemplate(meme) {
    if (typeof document === 'undefined' || !meme) return;
    var title = formatTemplateTitle(meme);
    var desc = formatTemplateDescription(meme);
    var url = getTemplateUrl(meme);
    var thumb = getThumbnailUrl(meme);

    document.title = title;
    setMeta('name', 'description', desc);
    setCanonical(url);

    setMeta('property', 'og:title', title);
    setMeta('property', 'og:description', desc);
    setMeta('property', 'og:image', thumb);
    setMeta('property', 'og:url', url);
    setMeta('property', 'og:type', 'video.other');
    setMeta('property', 'og:site_name', 'TamilMemes');

    setMeta('name', 'twitter:card', 'summary_large_image');
    setMeta('name', 'twitter:title', title);
    setMeta('name', 'twitter:description', desc);
    setMeta('name', 'twitter:image', thumb);

    setJsonLd('tm-video-schema', buildVideoObjectSchema(meme));
  }

  function findMemeBySlug(slug, list) {
    var pool = list || (typeof window !== 'undefined' && window.MEMES) || [];
    var target = String(slug || '').trim().toLowerCase();
    if (!target) return null;
    for (var i = 0; i < pool.length; i++) {
      if (getTemplateSlug(pool[i]) === target || String(pool[i].id || '').toLowerCase() === target) {
        return pool[i];
      }
    }
    return null;
  }

  return {
    SITE_ORIGIN: SITE_ORIGIN,
    DEFAULT_THUMBNAIL: DEFAULT_THUMBNAIL,
    cleanUrl: cleanUrl,
    slugify: slugify,
    getTemplateSlug: getTemplateSlug,
    getTemplatePath: getTemplatePath,
    getTemplateUrl: getTemplateUrl,
    getPrimaryCategory: getPrimaryCategory,
    getCategoryActorLabel: getCategoryActorLabel,
    getCategoryPageHref: getCategoryPageHref,
    getThumbnailUrl: getThumbnailUrl,
    getUploadDate: getUploadDate,
    formatTemplateTitle: formatTemplateTitle,
    formatTemplateDescription: formatTemplateDescription,
    formatThumbnailAlt: formatThumbnailAlt,
    getWhatsAppShareText: getWhatsAppShareText,
    buildVideoObjectSchema: buildVideoObjectSchema,
    setJsonLd: setJsonLd,
    updateMetaForTemplate: updateMetaForTemplate,
    findMemeBySlug: findMemeBySlug
  };
});
