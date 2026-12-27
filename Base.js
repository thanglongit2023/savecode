/*!
 * VTrick Base Library (Standalone Replacement for VTrick v1.8.26)
 * Provides: shortCodeIfy, Blogger image resizer, LazyLoad (data-image & img.lazyload),
 *           jQuery .toc() plugin for Auto ToC, and Sticky Sidebar helper.
 */
(function (window, document, $) {
  'use strict';

  /**
   * Parse VTrick shortcodes like: $results={5} $label={recent} $type={block}
   * Returns the value string if found, or false if not present.
   */
  window.shortCodeIfy = function (text, key) {
    if (!text || !key) return false;
    var escaped = String(key).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    var re = new RegExp('\\$' + escaped + '=\\{([^}]*)\\}', 'i');
    var match = String(text).match(re);
    return match ? match[1].trim() : false;
  };

  /**
   * Resize Blogger / Googleusercontent image URLs to match target width/height.
   */
  window.vtrickResizeImage = function (url, width, height) {
    var fallback =
      (typeof window.noThumbnail === 'string' && window.noThumbnail) ||
      'https://4.bp.blogspot.com/-eALXtf-Ljts/WrQYAbzcPUI/AAAAAAAABjY/vptx-N2H46oFbiCqbSe2JgVSlHhyl0MwQCK4BGAYYCw/s72-c/nth-ify.png';

    if (!url || /blank\.gif/i.test(url)) {
      return fallback;
    }

    var w = Math.max(72, Math.min(1600, Math.round(width || 400)));
    var sizeToken = height
      ? 'w' + w + '-h' + Math.max(72, Math.round(height)) + '-p-k-no-nu'
      : 'w' + w + '-rw';

    // Handle YouTube thumbnail URLs
    if (/img\.youtube\.com|i\.ytimg\.com/i.test(url)) {
      return url.replace(/\/(default|mqdefault|hqdefault|sddefault)\.jpg/i, '/hqdefault.jpg');
    }

    // Handle standard Blogger / Googleusercontent size segments (/s72-c/, /w72-h72-p-k-no-nu/, etc.)
    if (/\/(s\d+(-[a-z0-9-]+)?|w\d+(-h\d+)?(-[a-z0-9-]+)?)\//i.test(url)) {
      return url.replace(
        /\/(s\d+(-[a-z0-9-]+)?|w\d+(-h\d+)?(-[a-z0-9-]+)?)\//i,
        '/' + sizeToken + '/'
      );
    }

    // Handle =s72-c or =w72-h72 style query suffix on lh3.googleusercontent.com
    if (/=(s\d+|w\d+)/i.test(url)) {
      return url.replace(/=(s\d+|w\d+)[^&]*/i, '=' + sizeToken);
    }

    return url;
  };

  /**
   * Load a single lazy element ([data-image] or img.lazyload[data-src]).
   */
  function loadLazyElement(el) {
    if (!el || el.dataset.vtrickLoaded === '1') return;
    el.dataset.vtrickLoaded = '1';

    if (el.hasAttribute('data-image')) {
      var raw = el.getAttribute('data-image');
      var rect = el.getBoundingClientRect();
      var targetW = rect.width ? Math.ceil(rect.width * (window.devicePixelRatio > 1 ? 1.5 : 1)) : 480;
      var targetH = rect.height ? Math.ceil(rect.height * (window.devicePixelRatio > 1 ? 1.5 : 1)) : 0;

      if (el.classList.contains('author-avatar')) {
        targetW = 72;
        targetH = 72;
      }

      var finalUrl = window.vtrickResizeImage(raw, targetW, targetH);
      el.style.backgroundImage = 'url("' + finalUrl.replace(/"/g, '\\"') + '")';
      el.classList.add('lazy-ify');
    }

    if (el.tagName === 'IMG' && el.hasAttribute('data-src')) {
      var src = el.getAttribute('data-src');
      if (src) {
        el.setAttribute('src', src);
        el.classList.add('lazy-ify');
      }
    }
  }

  /**
   * Initialize / refresh IntersectionObserver lazy-loading across the page or a subtree.
   */
  var lazyObserver = null;

  window.vtrickLazyLoad = function (root) {
    var container = root || document;
    var targets = container.querySelectorAll(
      '[data-image]:not([data-vtrick-loaded="1"]), img.lazyload[data-src]:not([data-vtrick-loaded="1"])'
    );
    if (!targets.length) return;

    if ('IntersectionObserver' in window) {
      if (!lazyObserver) {
        lazyObserver = new IntersectionObserver(
          function (entries, obs) {
            entries.forEach(function (entry) {
              if (entry.isIntersecting) {
                loadLazyElement(entry.target);
                obs.unobserve(entry.target);
              }
            });
          },
          { rootMargin: '200px 0px' }
        );
      }
      targets.forEach(function (el) {
        lazyObserver.observe(el);
      });
    } else {
      targets.forEach(loadLazyElement);
    }
  };

  /**
   * jQuery .lazyify() plugin alias for compatibility.
   */
  if ($) {
    $.fn.lazyify = function () {
      this.each(function () {
        loadLazyElement(this);
      });
      return this;
    };

    /**
     * jQuery .toc({ content: '#post-body', headings: 'h2,h3' }) plugin
     * Used directly by VTrick's inline Auto ToC & Manual ToC scripts.
     */
    $.fn.toc = function (options) {
      var settings = $.extend(
        {
          content: '#post-body',
          headings: 'h2,h3'
        },
        options || {}
      );

      var usedIds = {};

      function slugify(str) {
        var base = String(str || 'section')
          .toLowerCase()
          .normalize('NFD')
          .replace(/[\u0300-\u036f]/g, '')
          .replace(/đ/g, 'd')
          .replace(/[^a-z0-9\s-]/g, '')
          .trim()
          .replace(/\s+/g, '-')
          .replace(/-+/g, '-');
        if (!base) base = 'section';
        var candidate = base;
        var idx = 2;
        while (usedIds[candidate] || document.getElementById(candidate)) {
          candidate = base + '-' + idx++;
        }
        usedIds[candidate] = true;
        return candidate;
      }

      return this.each(function () {
        var $tocRoot = $(this);
        var $content = $(settings.content);
        if (!$content.length) return;

        var $headings = $content.find(settings.headings).filter(function () {
          return $(this).text().trim().length > 0 && !$(this).closest('.tocify-wrap').length;
        });
        if (!$headings.length) return;

        $tocRoot.empty();

        var stack = [{ level: 0, $list: $tocRoot }];

        $headings.each(function () {
          var $h = $(this);
          var level = parseInt(this.tagName.substring(1), 10) || 2;
          var id = $h.attr('id');
          if (!id) {
            id = slugify($h.text());
            $h.attr('id', id);
          }

          while (stack.length > 1 && stack[stack.length - 1].level >= level) {
            stack.pop();
          }

          var parent = stack[stack.length - 1];
          var $targetList = parent.$list;

          if (level > parent.level && parent.level !== 0) {
            var $lastLi = $targetList.children('li').last();
            if ($lastLi.length) {
              var $subList = $lastLi.children('ol').first();
              if (!$subList.length) {
                $subList = $('<ol></ol>').appendTo($lastLi);
              }
              $targetList = $subList;
              stack.push({ level: level, $list: $targetList });
            }
          } else if (parent.level === 0) {
            stack[0].level = level;
          }

          var $li = $('<li></li>');
          var $a = $('<a></a>')
            .attr('href', '#' + id)
            .text($h.text().trim());
          $li.append($a);
          $targetList.append($li);
        });
      });
    };

    /**
     * Lightweight Sticky Sidebar plugin (.theiaStickySidebar compatible).
     */
    $.fn.theiaStickySidebar = function (options) {
      var opts = $.extend({ additionalMarginTop: 75 }, options || {});
      return this.each(function () {
        var $el = $(this);
        if (window.matchMedia('(max-width: 980px)').matches) return;
        $el.css({
          position: 'sticky',
          top: opts.additionalMarginTop + 'px',
          alignSelf: 'flex-start'
        });
      });
    };
  }

  // Run initial lazy load once DOM is ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () {
      window.vtrickLazyLoad(document);
    });
  } else {
    window.vtrickLazyLoad(document);
  }
})(window, document, window.jQuery);