/*
  Sectionsmith preview bridge. Runs inside the preview iframe and does what Shopify's
  theme editor does around a section:
  - swaps in freshly rendered section HTML and fires shopify:section:unload / :load
  - loads any asset scripts the new HTML needs (innerHTML never runs <script>)
  - fires shopify:block:select / :deselect and outlines the selected block
  - keeps links from navigating away from the preview
  The parent page calls window.__ssPreview.* directly (same origin).
*/
(function () {
  var root = document.getElementById('ss-preview-root');
  if (!root) return;

  var loadedScripts = new Set();
  var loadedStyles = new Set();
  var selectedId = null;
  var outline = document.createElement('div');
  outline.setAttribute('aria-hidden', 'true');
  outline.style.cssText =
    'position:absolute;pointer-events:none;z-index:2147483646;border:2px solid #2f7d3a;border-radius:2px;box-shadow:0 0 0 1px rgba(255,255,255,.85);display:none;transition:all 120ms ease';
  document.body.appendChild(outline);

  document.querySelectorAll('script[src]').forEach(function (script) {
    loadedScripts.add(script.src);
  });
  document.head.querySelectorAll('link[rel="stylesheet"]').forEach(function (link) {
    loadedStyles.add(link.href);
  });
  // Sections load their CSS with a <link> in their own markup. Copy those links into
  // <head> once, so swapping the section's HTML never drops its styles.
  root.querySelectorAll('link[rel="stylesheet"]').forEach(function (link) {
    if (loadedStyles.has(link.href)) return;
    loadedStyles.add(link.href);
    var copy = document.createElement('link');
    copy.rel = 'stylesheet';
    copy.href = link.href;
    document.head.appendChild(copy);
  });

  function sectionElement() {
    return root.querySelector('.shopify-section');
  }

  function sectionId() {
    var el = sectionElement();
    return el ? el.id.replace('shopify-section-', '') : '';
  }

  function fire(target, name, detail) {
    if (!target) return;
    target.dispatchEvent(new CustomEvent(name, { bubbles: true, cancelable: false, detail: detail }));
  }

  function blockElement(blockId) {
    var found = null;
    root.querySelectorAll('[data-shopify-editor-block]').forEach(function (el) {
      if (found) return;
      try {
        if (JSON.parse(el.getAttribute('data-shopify-editor-block')).id === blockId) found = el;
      } catch {
        /* ignore malformed attributes */
      }
    });
    return found;
  }

  function placeOutline() {
    var el = selectedId ? blockElement(selectedId) : null;
    if (!el) {
      outline.style.display = 'none';
      return;
    }
    var rect = el.getBoundingClientRect();
    // Tiny blocks (a hotspot's <details>) show their own open state; an outline would only add noise.
    if (rect.width < 32 || rect.height < 32) {
      outline.style.display = 'none';
      return;
    }
    outline.style.display = 'block';
    outline.style.top = rect.top + window.scrollY - 4 + 'px';
    outline.style.left = rect.left + window.scrollX - 4 + 'px';
    outline.style.width = rect.width + 8 + 'px';
    outline.style.height = rect.height + 8 + 'px';
  }

  function hoistAssets(fragment) {
    fragment.querySelectorAll('link[rel="stylesheet"]').forEach(function (link) {
      var href = new URL(link.getAttribute('href'), document.baseURI).href;
      if (!loadedStyles.has(href)) {
        loadedStyles.add(href);
        var copy = document.createElement('link');
        copy.rel = 'stylesheet';
        copy.href = href;
        document.head.appendChild(copy);
      }
      link.remove();
    });
  }

  function loadScripts() {
    root.querySelectorAll('script[src]').forEach(function (script) {
      var src = new URL(script.getAttribute('src'), document.baseURI).href;
      if (loadedScripts.has(src)) return;
      loadedScripts.add(src);
      var copy = document.createElement('script');
      copy.src = src;
      if (script.type) copy.type = script.type;
      document.head.appendChild(copy);
    });
  }

  var api = {
    update: function (html) {
      var id = sectionId();
      fire(sectionElement(), 'shopify:section:unload', { sectionId: id });
      var template = document.createElement('template');
      template.innerHTML = html;
      hoistAssets(template.content);
      root.replaceChildren(template.content);
      loadScripts();
      fire(sectionElement(), 'shopify:section:load', { sectionId: sectionId() });
      if (selectedId) {
        var el = blockElement(selectedId);
        fire(el, 'shopify:block:select', { blockId: selectedId, sectionId: sectionId(), load: true });
      }
      requestAnimationFrame(placeOutline);
    },
    selectBlock: function (blockId) {
      if (selectedId && selectedId !== blockId) api.deselectBlock();
      selectedId = blockId;
      var el = blockElement(blockId);
      if (!el) return;
      fire(el, 'shopify:block:select', { blockId: blockId, sectionId: sectionId(), load: false });
      var rect = el.getBoundingClientRect();
      if (rect.top < 0 || rect.bottom > window.innerHeight) {
        el.scrollIntoView({ block: 'center', behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
      }
      setTimeout(placeOutline, 260);
      requestAnimationFrame(placeOutline);
    },
    deselectBlock: function () {
      if (!selectedId) return;
      fire(blockElement(selectedId), 'shopify:block:deselect', { blockId: selectedId, sectionId: sectionId() });
      selectedId = null;
      placeOutline();
    },
  };

  window.__ssPreview = api;

  window.addEventListener('resize', placeOutline);
  window.addEventListener('scroll', placeOutline, { passive: true });
  document.addEventListener('toggle', function () { requestAnimationFrame(placeOutline); }, true);
  document.addEventListener('scroll', function () { requestAnimationFrame(placeOutline); }, true);

  document.addEventListener('click', function (event) {
    var link = event.target instanceof Element ? event.target.closest('a[href]') : null;
    if (!link) return;
    event.preventDefault();
    window.parent.postMessage({ type: 'sectionsmith:link', href: link.getAttribute('href') }, window.location.origin);
  });

  window.parent.postMessage({ type: 'sectionsmith:ready' }, window.location.origin);
})();
