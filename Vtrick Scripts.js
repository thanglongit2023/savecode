/*!
 * VTrick Theme Scripts (Standalone Replacement for VTrick v1.8.26)
 * Handles: Dark Mode, Fixed Header, Multi-level & Mobile Menu, Search Toggle,
 *          Mega Menu, Ticker, AJAX Content Blocks (block/grid/list/video/mini/comments),
 *          Related Posts, AJAX Load More, Share Popup & Copy Link, Post Ads Placement,
 *          Comments System Switcher, Sticky Sidebar, Cookie Consent, Back to Top.
 */
(function (window, document, $) {
  'use strict';

  if (!$) return;

  // Fallback defaults if not defined in XML
  var MONTH_NAMES = Array.isArray(window.monthNames)
    ? window.monthNames
    : [
        'January', 'February', 'March', 'April', 'May', 'June',
        'July', 'August', 'September', 'October', 'November', 'December'
      ];
  var DATE_FORMAT = typeof window.dateFormat === 'string' ? window.dateFormat : '{d} {m}, {y}';
  var FIXED_MENU = typeof window.fixedMenu !== 'undefined' ? !!window.fixedMenu : true;
  var FIXED_SIDEBAR = typeof window.fixedSidebar !== 'undefined' ? !!window.fixedSidebar : true;
  var NATIVE_DARK = typeof window.darkMode !== 'undefined' ? !!window.darkMode : false;
  var USER_DARK = typeof window.userDarkMode !== 'undefined' ? !!window.userDarkMode : true;
  var EXPORTIFY = window.exportify || {
    noTitle: 'No Title',
    viewAll: 'View All',
    postAuthor: true,
    postAuthorLabel: 'by',
    postDate: true,
    postDateLabel: '•'
  };
  var VIEW_ALL_TEXT =
    (typeof window.viewAllText === 'string' && window.viewAllText) ||
    EXPORTIFY.viewAll ||
    'View All';

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function formatDate(isoStr) {
    if (!isoStr) return '';
    var d = new Date(isoStr);
    if (isNaN(d.getTime())) return '';
    return DATE_FORMAT
      .replace('{d}', d.getDate())
      .replace('{m}', MONTH_NAMES[d.getMonth()] || '')
      .replace('{y}', d.getFullYear());
  }

  function getPostLink(entry) {
    if (!entry || !entry.link) return '#';
    for (var i = 0; i < entry.link.length; i++) {
      if (entry.link[i].rel === 'alternate') return entry.link[i].href;
    }
    return '#';
  }

  function getPostThumb(entry) {
    if (entry && entry.media$thumbnail && entry.media$thumbnail.url) {
      return entry.media$thumbnail.url;
    }
    var html = (entry && entry.content && entry.content.$t) || (entry && entry.summary && entry.summary.$t) || '';
    var m = html.match(/<img[^>]+src=["']([^"']+)["']/i);
    if (m && m[1]) return m[1];
    return (
      (typeof window.noThumbnail === 'string' && window.noThumbnail) ||
      'https://4.bp.blogspot.com/-eALXtf-Ljts/WrQYAbzcPUI/AAAAAAAABjY/vptx-N2H46oFbiCqbSe2JgVSlHhyl0MwQCK4BGAYYCw/s72-c/nth-ify.png'
    );
  }

  function isVideoThumb(url) {
    return /img\.youtube\.com|i\.ytimg\.com/i.test(url || '');
  }

  function getPostSnippet(entry, maxLen) {
    var raw =
      (entry && entry.summary && entry.summary.$t) ||
      (entry && entry.content && entry.content.$t) ||
      '';
    var text = $('<div>').html(raw).text().replace(/\s+/g, ' ').trim();
    if (text.length > maxLen) {
      text = text.substring(0, maxLen).trim() + '…';
    }
    return text;
  }

  function getCommentCount(entry) {
    if (entry && entry.thr$total && entry.thr$total.$t) {
      return parseInt(entry.thr$total.$t, 10) || 0;
    }
    return 0;
  }

  function buildFeedUrl(label, maxResults, isComments) {
    var base = isComments ? '/feeds/comments/default' : '/feeds/posts/default';
    if (!isComments && label && label.toLowerCase() !== 'recent') {
      base += '/-/' + encodeURIComponent(label);
    }
    return base + '?alt=json-in-script&max-results=' + (parseInt(maxResults, 10) || 5);
  }

  /**
   * Global copyFunction() called by onclick='copyFunction()' in XML share bar.
   */
  window.copyFunction = function () {
    var input = document.getElementById('getlink');
    var url = (input && input.value) || window.location.href;
    var badge = document.getElementById('LinkCopy');

    function showCopied() {
      if (!badge) return;
      badge.classList.add('copied');
      clearTimeout(badge._vtrickTimer);
      badge._vtrickTimer = setTimeout(function () {
        badge.classList.remove('copied');
      }, 2200);
    }

    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(url).then(showCopied).catch(fallbackCopy);
    } else {
      fallbackCopy();
    }

    function fallbackCopy() {
      var ta = document.createElement('textarea');
      ta.value = url;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      try {
        document.execCommand('copy');
        showCopied();
      } catch (e) {}
      document.body.removeChild(ta);
    }
  };

  /* -----------------------------------------------------------
   * 1. Dark Mode
   * ----------------------------------------------------------- */
  function initDarkMode() {
    var html = document.documentElement;
    if (!NATIVE_DARK && USER_DARK) {
      try {
        if (localStorage.getItem('vtrick_dark_mode') === '1') {
          html.classList.add('is-dark');
        }
      } catch (e) {}

      $(document).on('click', '.darkmode-toggle', function (e) {
        e.preventDefault();
        html.classList.toggle('is-dark');
        try {
          localStorage.setItem('vtrick_dark_mode', html.classList.contains('is-dark') ? '1' : '0');
        } catch (err) {}
      });
    }
  }

  /* -----------------------------------------------------------
   * 2. Fixed Header & Back to Top
   * ----------------------------------------------------------- */
  function initScrollFeatures() {
    var $header = $('.header-inner');
    var $backTop = $('#back-top');
    var lastScroll = 0;

    $(window).on('scroll', function () {
      var st = $(this).scrollTop();

      if (FIXED_MENU && $header.length) {
        if (st > 120) {
          $header.addClass('is-fixed');
          if (st < lastScroll || st > 240) {
            $header.addClass('show');
          }
        } else {
          $header.removeClass('is-fixed show');
        }
      }

      if ($backTop.length) {
        if (st > 300) {
          $backTop.fadeIn(200);
        } else {
          $backTop.fadeOut(200);
        }
      }

      lastScroll = st;
    });

    $backTop.on('click', function (e) {
      e.preventDefault();
      $('html, body').animate({ scrollTop: 0 }, 450);
    });
  }

  /* -----------------------------------------------------------
   * 3. Multi-level Menu (_ / __) + Mobile Slide Menu + Search
   * ----------------------------------------------------------- */
  function initMenusAndSearch() {
    var $menu = $('#vtrick-pro-main-nav-menu');
    if ($menu.length) {
      var $items = $menu.children('li').toArray();
      var $lastL1 = null;
      var $lastL2 = null;

      $items.forEach(function (li) {
        var $li = $(li);
        var $a = $li.children('a').first();
        var rawText = $a.text();

        if (/^__/.test(rawText) && $lastL2) {
          $a.text(rawText.replace(/^__/, '').trim());
          var $sub2 = $lastL2.children('ul');
          if (!$sub2.length) {
            $lastL2.addClass('has-sub');
            $sub2 = $('<ul class="sub-menu2 m-sub"></ul>').appendTo($lastL2);
          }
          $li.appendTo($sub2);
        } else if (/^_/.test(rawText) && $lastL1) {
          $a.text(rawText.replace(/^_/, '').trim());
          var $sub1 = $lastL1.children('ul');
          if (!$sub1.length) {
            $lastL1.addClass('has-sub');
            $sub1 = $('<ul class="sub-menu m-sub"></ul>').appendTo($lastL1);
          }
          $li.appendTo($sub1);
          $lastL2 = $li;
        } else {
          $lastL1 = $li;
          $lastL2 = null;
        }
      });

      $('#vtrick-pro-main-nav .widget').addClass('show-menu');

      // Build Mobile Menu
      var $mobileNav = $('#vtrick-pro-mobile-menu');
      if ($mobileNav.length) {
        var $cloned = $menu.clone().removeAttr('id');
        $cloned.find('.mega-menu').removeClass('has-sub mega-menu');
        $cloned.find('li.has-sub').append('<div class="submenu-toggle" role="button" aria-label="Toggle submenu"></div>');
        $mobileNav.empty().append($cloned);

        $mobileNav.on('click', '.submenu-toggle', function (e) {
          e.preventDefault();
          var $parent = $(this).parent('li');
          $parent.toggleClass('show');
          $parent.children('ul').slideToggle(170);
        });
      }
    }

    // Clone footer social & menu into mobile drawer footer
    var $aboutSocial = $('.vtrick-pro-about-section ul.social-icons').first();
    if ($aboutSocial.length) {
      $('.mm-footer .mm-social').empty().append($aboutSocial.clone());
    }
    var $footerMenu = $('#footer-menu ul').first();
    if ($footerMenu.length) {
      $('.mm-footer .mm-menu').empty().append($footerMenu.clone());
    }

    // Mobile drawer toggle
    $(document).on('click', '.mobile-menu-toggle', function (e) {
      e.preventDefault();
      $('body').addClass('nav-active');
    });
    $(document).on('click', '.hide-vtrick-pro-mobile-menu, .overlay', function (e) {
      e.preventDefault();
      $('body').removeClass('nav-active');
    });

    // Header Search toggle
    $(document).on('click', '.show-search', function (e) {
      e.preventDefault();
      $('#main-search-wrap').fadeIn(150).find('.search-input').focus();
    });
    $(document).on('click', '.search-close', function () {
      $('#main-search-wrap').fadeOut(150);
    });
  }

  /* -----------------------------------------------------------
   * 4. Sidebar Social Icons Label Parsing ("URL # Label")
   * ----------------------------------------------------------- */
  function initSocialIcons() {
    $('.sidebar .social-icons a').each(function () {
      var $a = $(this);
      var href = $a.attr('href') || '';
      if (href.indexOf('#') !== -1) {
        var parts = href.split('#');
        var cleanUrl = parts[0].trim() || '#';
        var label = parts.slice(1).join('#').trim();
        $a.attr('href', cleanUrl);
        if (label) {
          $a.append('<span>' + escapeHtml(label) + '</span>');
        }
      }
    });
  }

  /* -----------------------------------------------------------
   * 5. Ticker News (PopularPosts or AJAX)
   * ----------------------------------------------------------- */
  function activateTicker($container) {
    var $items = $container.find('.ticker-item');
    if (!$items.length) return;

    var idx = 0;
    $items.removeClass('active').eq(0).addClass('active');

    if (!$container.find('.ticker-nav').length && $items.length > 1) {
      var $nav = $(
        '<div class="ticker-nav">' +
          '<a class="tn-prev" href="javascript:;" role="button" aria-label="Previous"></a>' +
          '<a class="tn-next" href="javascript:;" role="button" aria-label="Next"></a>' +
        '</div>'
      );
      $container.append($nav);

      function showIdx(nextIdx) {
        idx = (nextIdx + $items.length) % $items.length;
        $items.removeClass('active').eq(idx).addClass('active');
      }

      var timer = setInterval(function () {
        showIdx(idx + 1);
      }, 4500);

      $nav.on('click', '.tn-prev', function (e) {
        e.preventDefault();
        clearInterval(timer);
        showIdx(idx - 1);
      });
      $nav.on('click', '.tn-next', function (e) {
        e.preventDefault();
        clearInterval(timer);
        showIdx(idx + 1);
      });
    }
  }

  /* -----------------------------------------------------------
   * 6. AJAX Content Renderer (Mega Menu, Block/Grid/List/Video/Mini/Comments/Related)
   * ----------------------------------------------------------- */
  function renderEntryCard(entry, idx, type) {
    var title = escapeHtml((entry.title && entry.title.$t) || EXPORTIFY.noTitle);
    var url = escapeHtml(getPostLink(entry));
    var thumb = escapeHtml(getPostThumb(entry));
    var mediaClass = isVideoThumb(thumb) ? 'is-video' : 'is-image';
    var dateStr = formatDate(entry.published && entry.published.$t);
    var cmtCount = getCommentCount(entry);
    var cmtHtml = cmtCount > 0 ? '<span class="cmt-count">' + cmtCount + '</span>' : '';
    var metaHtml = EXPORTIFY.postDate
      ? '<div class="entry-meta"><span class="entry-time mi">' + escapeHtml(dateStr) + '</span>' + cmtHtml + '</div>'
      : '';

    if (type === 'mega') {
      return (
        '<div class="mega-item item-' + idx + '">' +
          '<a class="entry-image-wrap ' + mediaClass + '" href="' + url + '" title="' + title + '">' +
            '<svg class="entry-thumb" viewBox="0 0 16 9" data-image="' + thumb + '"></svg>' +
          '</a>' +
          '<h2 class="entry-title"><a href="' + url + '" title="' + title + '">' + title + '</a></h2>' +
        '</div>'
      );
    }

    if (type === 'block') {
      var excerpt = idx === 1 ? '<p class="entry-excerpt excerpt">' + escapeHtml(getPostSnippet(entry, 160)) + '</p>' : '';
      return (
        '<div class="block-item item-' + idx + '">' +
          (idx !== 1
            ? '<a class="entry-image-wrap ' + mediaClass + '" href="' + url + '" title="' + title + '">' +
                '<svg class="entry-thumb" viewBox="0 0 16 9" data-image="' + thumb + '"></svg>' +
              '</a>'
            : '') +
          '<div class="entry-header">' +
            metaHtml +
            '<h2 class="entry-title"><a href="' + url + '" title="' + title + '">' + title + '</a></h2>' +
            excerpt +
          '</div>' +
        '</div>'
      );
    }

    if (type === 'list') {
      var snippet = escapeHtml(getPostSnippet(entry, 140));
      return (
        '<div class="list-item item-' + idx + '">' +
          '<a class="entry-image-wrap ' + mediaClass + '" href="' + url + '" title="' + title + '">' +
            '<svg class="entry-thumb" viewBox="0 0 16 9" data-image="' + thumb + '"></svg>' +
          '</a>' +
          '<div class="entry-header">' +
            '<h2 class="entry-title"><a href="' + url + '" title="' + title + '">' + title + '</a></h2>' +
            '<p class="entry-excerpt excerpt">' + snippet + '</p>' +
            metaHtml +
          '</div>' +
        '</div>'
      );
    }

    if (type === 'mini') {
      return (
        '<div class="mini-item item-' + idx + '">' +
          '<a class="entry-image-wrap ' + mediaClass + '" href="' + url + '" title="' + title + '">' +
            '<svg class="entry-thumb" viewBox="0 0 16 9" data-image="' + thumb + '"></svg>' +
          '</a>' +
          '<div class="entry-header">' +
            '<h2 class="entry-title"><a href="' + url + '" title="' + title + '">' + title + '</a></h2>' +
          '</div>' +
        '</div>'
      );
    }

    if (type === 'related') {
      return (
        '<div class="related-item item-' + idx + '">' +
          '<a class="entry-image-wrap ' + mediaClass + '" href="' + url + '" title="' + title + '">' +
            '<svg class="entry-thumb" viewBox="0 0 16 9" data-image="' + thumb + '"></svg>' +
          '</a>' +
          '<div class="entry-header">' +
            '<h2 class="entry-title"><a href="' + url + '" title="' + title + '">' + title + '</a></h2>' +
            metaHtml +
          '</div>' +
        '</div>'
      );
    }

    var itemClass = type === 'video' ? 'video-item' : 'grid-item';
    return (
      '<div class="' + itemClass + ' item-' + idx + '">' +
        '<a class="entry-image-wrap ' + (type === 'video' ? 'is-video' : mediaClass) + '" href="' + url + '" title="' + title + '">' +
          '<svg class="entry-thumb" viewBox="0 0 16 9" data-image="' + thumb + '"></svg>' +
        '</a>' +
        '<div class="entry-header">' +
          '<h2 class="entry-title"><a href="' + url + '" title="' + title + '">' + title + '</a></h2>' +
          metaHtml +
        '</div>' +
      '</div>'
    );
  }

  function renderCommentItem(entry, idx) {
    var author = (entry.author && entry.author[0]) || {};
    var name = escapeHtml((author.name && author.name.$t) || 'Anonymous');
    var avatar =
      (author.gd$image && author.gd$image.src && !/blank\.gif/i.test(author.gd$image.src)
        ? author.gd$image.src
        : 'https://4.bp.blogspot.com/-oSjP8F09qxo/Wy1J9dp7b0I/AAAAAAAACF0/ggcRfLCFQ9s2SSaeL9BFSE2wyTYzQaTyQCK4BGAYYCw/s72-c/avatar.jpg');
    var url = escapeHtml(getPostLink(entry));
    var text = escapeHtml(getPostSnippet(entry, 90));

    return (
      '<div class="cmm1-item item-' + idx + '">' +
        '<a class="entry-inner" href="' + url + '">' +
          '<span class="entry-image-wrap"><span class="entry-thumb" data-image="' + escapeHtml(avatar) + '"></span></span>' +
          '<div class="entry-header">' +
            '<h2 class="entry-title">' + name + '</h2>' +
            '<p class="cmm-snippet excerpt">' + text + '</p>' +
          '</div>' +
        '</a>' +
      '</div>'
    );
  }

  function loadShortcodeWidget($el, shortcode, context) {
    var results = parseInt(window.shortCodeIfy(shortcode, 'results'), 10) || (context === 'mega' ? 5 : 4);
    var label = window.shortCodeIfy(shortcode, 'label') || 'recent';
    var type = (window.shortCodeIfy(shortcode, 'type') || (context === 'mega' ? 'mega' : 'grid')).toLowerCase();
    var isComments = type === 'comments';

    $el.html('<div class="loader"></div>');

    // Add "View All" link on content sections
    if (context === 'section' && !isComments) {
      var $titleWrap = $el.closest('.widget').find('.title-wrap').first();
      if ($titleWrap.length && !$titleWrap.find('a.wt-l').length) {
        var viewHref = label.toLowerCase() === 'recent' ? '/search' : '/search/label/' + encodeURIComponent(label);
        $titleWrap.append('<a class="wt-l" href="' + viewHref + '">' + escapeHtml(VIEW_ALL_TEXT) + '</a>');
      }
      if (type === 'block') {
        $el.closest('.widget').addClass('type-block');
      }
    }

    $.ajax({
      url: buildFeedUrl(label, results, isComments),
      type: 'GET',
      dataType: 'jsonp',
      success: function (data) {
        var entries = (data && data.feed && data.feed.entry) || [];
        if (!entries.length) {
          $el.html('<span class="error-msg"><b>No results found</b></span>');
          return;
        }

        var html = '';
        if (context === 'mega') {
          html = '<div class="mega-items">';
          entries.forEach(function (e, i) { html += renderEntryCard(e, i, 'mega'); });
          html += '</div>';
        } else if (context === 'ticker') {
          html = '<div class="ticker-items">';
          entries.forEach(function (e, i) {
            var t = escapeHtml((e.title && e.title.$t) || EXPORTIFY.noTitle);
            html += '<div class="ticker-item item-' + i + '"><h2 class="entry-title"><a href="' + escapeHtml(getPostLink(e)) + '">' + t + '</a></h2></div>';
          });
          html += '</div>';
        } else if (isComments) {
          html = '<div class="cmm1-items">';
          entries.forEach(function (e, i) { html += renderCommentItem(e, i); });
          html += '</div>';
        } else {
          var wrapClass =
            type === 'block' ? 'content-block block-items' :
            type === 'list' ? 'content-block list-items' :
            type === 'video' ? 'content-block video-items' :
            type === 'mini' ? 'mini-items' :
            'content-block grid-items';
          html = '<div class="' + wrapClass + '">';
          entries.forEach(function (e, i) { html += renderEntryCard(e, i, type); });
          html += '</div>';
        }

        $el.html(html);
        if (context === 'ticker') activateTicker($el);
        window.vtrickLazyLoad($el[0]);
      },
      error: function () {
        $el.html('<span class="error-msg"><b>Error loading content</b></span>');
      }
    });
  }

  function initAjaxBlocks() {
    // Ticker existing PopularPosts
    $('#ticker .widget-content').each(function () {
      var $wc = $(this);
      var sc = $wc.attr('data-shortcode');
      if (sc && sc.indexOf('{getContent}') !== -1) {
        loadShortcodeWidget($wc, sc, 'ticker');
      } else if ($wc.find('.ticker-items').length) {
        activateTicker($wc);
      }
    });

    // Mega Menu (lazy-loaded on first hover)
    $('#vtrick-pro-main-nav .mega-menu').each(function () {
      var $li = $(this);
      var $a = $li.children('a[data-shortcode]');
      if (!$a.length) return;
      var sc = $a.attr('data-shortcode');
      var $drop = $('<div class="ul"></div>').appendTo($li);
      var loaded = false;

      $li.one('mouseenter', function () {
        if (loaded) return;
        loaded = true;
        loadShortcodeWidget($drop, sc, 'mega');
      });
    });

    // Content Sections & Sidebar AJAX widgets
    $('#content-section-1 [data-shortcode], #content-section-2 [data-shortcode], #sidebar [data-shortcode]').each(function () {
      var $wc = $(this);
      var sc = $wc.attr('data-shortcode');
      if (sc && sc.indexOf('{getContent}') !== -1) {
        var ctx = $wc.closest('#sidebar').length ? 'sidebar' : 'section';
        loadShortcodeWidget($wc, sc, ctx);
      }
    });

    // Related Posts
    var $relatedWrap = $('#related-wrap');
    if ($relatedWrap.length) {
      var $cfg = $('#vtrick-pro-related-posts [data-shortcode]');
      var sc = $cfg.attr('data-shortcode') || '$results={4}';
      var maxRes = parseInt(window.shortCodeIfy(sc, 'results'), 10) || 4;
      var customTitle = window.shortCodeIfy(sc, 'title');
      if (customTitle) {
        $relatedWrap.find('.related-title .t-text').text(customTitle);
      }
      var label = $relatedWrap.find('.related-tag').attr('data-label') || 'recent';
      var $target = $relatedWrap.find('.vtrick-pro-related-content');
      $target.html('<div class="loader"></div>');

      var currentUrl = window.location.href.split('#')[0].split('?')[0];

      $.ajax({
        url: buildFeedUrl(label, maxRes + 2, false),
        type: 'GET',
        dataType: 'jsonp',
        success: function (data) {
          var entries = ((data && data.feed && data.feed.entry) || []).filter(function (e) {
            return getPostLink(e).split('#')[0].split('?')[0] !== currentUrl;
          }).slice(0, maxRes);

          if (!entries.length) {
            $relatedWrap.hide();
            return;
          }
          var html = '<div class="related-posts">';
          entries.forEach(function (e, i) { html += renderEntryCard(e, i, 'related'); });
          html += '</div>';
          $target.html(html);
          window.vtrickLazyLoad($target[0]);
        },
        error: function () {
          $relatedWrap.hide();
        }
      });
    }
  }

  /* -----------------------------------------------------------
   * 7. AJAX Load More Pagination
   * ----------------------------------------------------------- */
  function initLoadMore() {
    $(document).on('click', '#vtrick-pro-load-more-link', function (e) {
      e.preventDefault();
      var $btn = $(this);
      var nextUrl = $btn.attr('data-load');
      if (!nextUrl) return;

      var $pager = $('#blog-pager');
      $btn.hide();
      $pager.find('.loading').show();

      $.ajax({
        url: nextUrl,
        type: 'GET',
        dataType: 'html',
        success: function (html) {
          var $doc = $($.parseHTML(html));
          var $newPosts = $doc.find('.index-post-wrap .blog-post');
          var $nextBtn = $doc.find('#vtrick-pro-load-more-link');

          if ($newPosts.length) {
            $newPosts.addClass('post-animated post-fadeInUp');
            $('.index-post-wrap').append($newPosts);
            window.vtrickLazyLoad($('.index-post-wrap')[0]);
          }

          $pager.find('.loading').hide();
          if ($nextBtn.length && $nextBtn.attr('data-load')) {
            $btn.attr('data-load', $nextBtn.attr('data-load')).show();
          } else {
            $pager.find('.no-more').addClass('show');
          }
        },
        error: function () {
          $pager.find('.loading').hide();
          $btn.show();
        }
      });
    });
  }

  /* -----------------------------------------------------------
   * 8. Post Page Enhancements (Ads, Share Popup, Comments Switcher)
   * ----------------------------------------------------------- */
  function initPostEnhancements() {
    // Move post ads into designated containers
    if ($('#before-ad').length && $('#vtrick-pro-main-before-ad .widget').length) {
      $('#vtrick-pro-main-before-ad').appendTo('#before-ad');
    }
    if ($('#after-ad').length && $('#vtrick-pro-main-after-ad .widget').length) {
      $('#vtrick-pro-main-after-ad').appendTo('#after-ad');
    }
    if ($('#post-footer-ads').length && $('#vtrick-pro-post-footer-ads .widget').length) {
      $('#vtrick-pro-post-footer-ads').appendTo('#post-footer-ads');
    }

    // Inline Contact Form shortcode {contactForm}
    if ($('#ContactForm1').length) {
      $('#post-body').find('b, p, div').each(function () {
        if ($(this).children().length === 0 && $(this).text().trim().toLowerCase() === '{contactform}') {
          $(this).replaceWith($('#ContactForm1'));
        }
      });
    }

    // Popup Share Windows (.window-ify)
    $(document).on('click', '.window-ify', function (e) {
      e.preventDefault();
      var url = $(this).attr('data-url');
      if (!url) return;
      if (/^mailto:/i.test(url)) {
        window.location.href = url;
        return;
      }
      var w = parseInt($(this).attr('data-width'), 10) || 600;
      var h = parseInt($(this).attr('data-height'), 10) || 500;
      var left = Math.round((window.screen.width - w) / 2);
      var top = Math.round((window.screen.height - h) / 2);
      window.open(
        url,
        'vtrickShare',
        'width=' + w + ',height=' + h + ',left=' + left + ',top=' + top + ',menubar=no,toolbar=no,resizable=yes,scrollbars=yes'
      );
    });

    // Show comments link count in post header
    $('.entry-comments-link').addClass('show');

    // Comments System Switcher
    var $cmtWrap = $('.vtrick-pro-blog-post-comments');
    if ($cmtWrap.length) {
      var sc = $cmtWrap.attr('data-shortcode') || '$type={blogger}';
      var cmtType = (window.shortCodeIfy(sc, 'type') || 'blogger').toLowerCase();

      if (cmtType === 'facebook') {
        $cmtWrap.addClass('comments-system-facebook').show();
        var canonical = ($('link[rel="canonical"]').attr('href') || window.location.href);
        var fbTheme = document.documentElement.classList.contains('is-dark')
          ? 'dark'
          : (window.fbCommentsTheme || 'light');
        $('#comments').html(
          '<div class="fb-comments" data-colorscheme="' + escapeHtml(fbTheme) +
          '" data-href="' + escapeHtml(canonical) +
          '" data-numposts="5" data-width="100%"></div>'
        );
      } else if (cmtType === 'disqus') {
        $cmtWrap.addClass('comments-system-disqus').show();
        $('#comments').html('<div id="disqus_thread"></div>');
      } else if (cmtType !== 'hide') {
        $cmtWrap.addClass('comments-system-blogger').show();
      }
    }
  }

  /* -----------------------------------------------------------
   * 9. Cookie Consent Banner
   * ----------------------------------------------------------- */
  function initCookieConsent() {
    var $box = $('#vtrick-pro-cookie-ify');
    if (!$box.length) return;

    var key = 'vtrick_cookie_accepted';
    try {
      var saved = localStorage.getItem(key);
      if (saved && parseInt(saved, 10) > Date.now()) {
        return;
      }
    } catch (e) {}

    var sc = $box.find('[data-shortcode]').attr('data-shortcode') || '';
    var okText = window.shortCodeIfy(sc, 'ok');
    var days = parseInt(window.shortCodeIfy(sc, 'days'), 10) || 7;
    if (okText) {
      $('#vtrick-pro-cookie-ify-accept').text(okText);
    }

    $box.show();
    setTimeout(function () {
      $box.addClass('is-visible');
    }, 300);

    $('#vtrick-pro-cookie-ify-accept').on('click', function (e) {
      e.preventDefault();
      $box.removeClass('is-visible');
      setTimeout(function () {
        $box.hide();
      }, 350);
      try {
        localStorage.setItem(key, String(Date.now() + days * 86400000));
      } catch (err) {}
    });
  }

  /* -----------------------------------------------------------
   * Boot
   * ----------------------------------------------------------- */
  $(document).ready(function () {
    initDarkMode();
    initScrollFeatures();
    initMenusAndSearch();
    initSocialIcons();
    initAjaxBlocks();
    initLoadMore();
    initPostEnhancements();
    initCookieConsent();

    if (FIXED_SIDEBAR && $('#sidebar-wrapper').length) {
      $('#sidebar-wrapper').theiaStickySidebar({ additionalMarginTop: 75 });
    }

    window.vtrickLazyLoad(document);
  });
})(window, document, window.jQuery);