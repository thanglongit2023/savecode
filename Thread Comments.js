/*!
 * VTrick Threaded Comments (Standalone Replacement for VTrick v1.8.26)
 * Handles: Blogger threaded comment replies (#comment-editor relocation),
 *          Cancel reply, Comment pagination (.loadmore), and Sort toggle (#comment-sortbox).
 */
(function (window, document) {
  'use strict';

  var PAGE_SIZE = 10;

  function initThreadedComments() {
    var holder = document.getElementById('comment-holder');
    var list = document.getElementById('top-ra');
    var editor = document.getElementById('comment-editor');
    var editorSrcLink = document.getElementById('comment-editor-src');

    if (!holder || !list) return;

    var baseSrc = editorSrcLink ? editorSrcLink.getAttribute('href') : '';
    var topContainer = document.getElementById('top-ce');
    var commentForm = document.querySelector('#comments .comment-form');
    var topContinue = document.getElementById('top-continue');
    var sortCheckbox = document.getElementById('comment-sortbox');
    var controlBar = holder.querySelector('.comment-control');
    var loadMoreWraps = holder.querySelectorAll('.loadmore');

    var topLevelItems = Array.prototype.slice.call(list.children).filter(function (el) {
      return el.classList && el.classList.contains('comment');
    });

    var visibleCount = PAGE_SIZE;

    function triggerLazy(root) {
      if (typeof window.vtrickLazyLoad === 'function') {
        window.vtrickLazyLoad(root || holder);
      } else {
        var imgs = (root || holder).querySelectorAll('img.lazyload[data-src]');
        imgs.forEach(function (img) {
          if (!img.getAttribute('src')) {
            img.setAttribute('src', img.getAttribute('data-src'));
          }
        });
      }
    }

    function updateVisibleComments() {
      var items = Array.prototype.slice.call(list.children).filter(function (el) {
        return el.classList && el.classList.contains('comment');
      });

      items.forEach(function (li, idx) {
        if (idx < visibleCount) {
          li.classList.remove('hidden');
        } else {
          li.classList.add('hidden');
        }
      });

      var hasMore = visibleCount < items.length;
      loadMoreWraps.forEach(function (wrap) {
        var link = wrap.querySelector('a');
        if (hasMore) {
          wrap.classList.remove('hidden');
          if (link) link.classList.remove('hidden');
        } else {
          wrap.classList.add('hidden');
          if (link) link.classList.add('hidden');
        }
      });

      triggerLazy(list);
    }

    // Initial reveal of top-level comments (XML starts them with .hidden)
    updateVisibleComments();

    // Load More click handler
    loadMoreWraps.forEach(function (wrap) {
      var link = wrap.querySelector('a');
      if (!link) return;
      link.addEventListener('click', function (e) {
        e.preventDefault();
        visibleCount += PAGE_SIZE;
        updateVisibleComments();
      });
    });

    // Sort toggle (First <-> Last)
    if (sortCheckbox) {
      sortCheckbox.addEventListener('change', function () {
        var items = Array.prototype.slice.call(list.children).filter(function (el) {
          return el.classList && el.classList.contains('comment');
        });
        items.reverse().forEach(function (li) {
          list.appendChild(li);
        });
        if (controlBar) {
          controlBar.classList.toggle('top', sortCheckbox.checked);
        }
        updateVisibleComments();
      });
    }

    // Comment editor relocation for replies
    if (!editor || !baseSrc) return;

    // Create reusable Cancel Reply button
    var cancelWrap = document.createElement('div');
    cancelWrap.className = 'cancel-reply';
    cancelWrap.style.display = 'none';
    var cancelBtn = document.createElement('button');
    cancelBtn.type = 'button';
    cancelBtn.className = 'cancel-button';
    cancelBtn.textContent = 'Cancel';
    cancelWrap.appendChild(cancelBtn);

    function resetEditorToMain() {
      var home = commentForm || topContainer;
      if (!home) return;
      if (editor.parentNode !== home) {
        home.appendChild(editor);
      }
      cancelWrap.style.display = 'none';
      if (editor.getAttribute('src') !== baseSrc) {
        editor.setAttribute('src', baseSrc);
      }
      if (topContinue) {
        topContinue.style.display = '';
      }
    }

    function moveEditorToReply(commentId) {
      var targetBox = document.getElementById('c' + commentId + '-ce');
      if (!targetBox) return;

      var sep = baseSrc.indexOf('?') === -1 ? '?' : '&';
      var replySrc = baseSrc + sep + 'parentID=' + encodeURIComponent(commentId);

      targetBox.appendChild(editor);
      targetBox.appendChild(cancelWrap);
      cancelWrap.style.display = 'block';
      editor.setAttribute('src', replySrc);

      if (topContinue) {
        topContinue.style.display = '';
      }
    }

    cancelBtn.addEventListener('click', function (e) {
      e.preventDefault();
      resetEditorToMain();
    });

    // Delegate click on Reply links
    holder.addEventListener('click', function (e) {
      var link = e.target.closest ? e.target.closest('a.comment-reply') : null;
      if (!link) return;

      var commentId = link.getAttribute('data-comment-id');
      if (commentId) {
        e.preventDefault();
        moveEditorToReply(commentId);
      } else if (topContinue && topContinue.contains(link)) {
        e.preventDefault();
        if (topContainer) {
          topContainer.appendChild(editor);
          topContainer.appendChild(cancelWrap);
          cancelWrap.style.display = 'block';
          editor.setAttribute('src', baseSrc);
          topContainer.scrollIntoView({ behavior: 'smooth', block: 'center' });
        } else {
          resetEditorToMain();
        }
      }
    });

    // Load default comment form if comments exist and top-ce is used
    if (topLevelItems.length > 0 && commentForm && topContainer) {
      // Keep original Blogger iframe in commentForm; ready for replies
      triggerLazy(holder);
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initThreadedComments);
  } else {
    initThreadedComments();
  }
})(window, document);