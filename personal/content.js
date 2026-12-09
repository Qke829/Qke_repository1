(() => {
  "use strict";
  const frame = document.querySelector(".content-frame");
  if (!frame) return;
  const mode = document.body.dataset.mode === "post" ? "post" : "list";
  let section = frame.dataset.section || document.body.dataset.section || "";

  const showState = (message, error = false) => {
    frame.replaceChildren();
    frame.classList.remove("has-content");
    const state = document.createElement("div");
    state.className = error ? "content-empty content-error" : "content-empty";
    const mark = document.createElement("span");
    mark.textContent = error ? "!" : "00";
    mark.setAttribute("aria-hidden", "true");
    const text = document.createElement("p");
    text.textContent = message;
    state.append(mark, text);
    frame.append(state);
  };

  const URL_PATTERN = /https?:\/\/[^\s<>"'`）】」，。、；！？]+/g;
  const TRAILING_PUNCT = /[.,;:!?]+$/;

  const makeLink = url => {
    const link = document.createElement("a");
    link.href = url;
    link.textContent = url;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    return link;
  };

  const renderText = block => {
    const paragraph = document.createElement("p");
    paragraph.className = "content-text";
    const text = block.text;
    URL_PATTERN.lastIndex = 0;
    let match;
    let lastIndex = 0;
    let linked = false;
    while ((match = URL_PATTERN.exec(text)) !== null) {
      let url = match[0];
      const trimmed = url.match(TRAILING_PUNCT);
      if (trimmed && url.length > trimmed[0].length + 4) url = url.slice(0, url.length - trimmed[0].length);
      if (match.index > lastIndex) paragraph.append(text.slice(lastIndex, match.index));
      paragraph.append(makeLink(url));
      lastIndex = match.index + url.length;
      linked = true;
    }
    if (!linked) {
      paragraph.textContent = text;
      return paragraph;
    }
    if (lastIndex < text.length) paragraph.append(text.slice(lastIndex));
    return paragraph;
  };

  const openLightbox = (src, caption) => {
    const box = document.createElement("div");
    box.className = "lightbox";
    const big = document.createElement("img");
    big.src = src;
    big.alt = "";
    const closeBtn = document.createElement("button");
    closeBtn.type = "button";
    closeBtn.className = "lightbox-close";
    closeBtn.setAttribute("aria-label", "关闭大图");
    closeBtn.innerHTML = '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" fill="none"/></svg>';
    closeBtn.addEventListener("click", event => {
      event.stopPropagation();
      close();
    });
    box.append(big, closeBtn);
    if (caption) {
      const note = document.createElement("p");
      note.className = "lightbox-caption";
      note.textContent = caption;
      box.append(note);
    }
    const close = () => {
      box.classList.remove("is-open");
      document.body.style.overflow = "";
      window.setTimeout(() => box.remove(), 220);
    };
    box.addEventListener("click", close);
    document.addEventListener("keydown", event => {
      if (event.key === "Escape" && box.isConnected) close();
    }, { once: true });
    document.body.style.overflow = "hidden";
    document.body.append(box);
    window.requestAnimationFrame(() => box.classList.add("is-open"));
  };

  const renderImage = block => {
    const figure = document.createElement("figure");
    figure.className = "content-figure";
    const image = document.createElement("img");
    image.className = "content-image";
    image.src = "../" + block.src.split("/").map(encodeURIComponent).join("/");
    image.alt = block.alt || "";
    image.loading = "lazy";
    image.decoding = "async";
    image.addEventListener("click", () => openLightbox(image.src, block.caption));
    image.addEventListener("error", () => {
      figure.classList.add("image-unavailable");
      image.remove();
      const notice = document.createElement("p");
      notice.className = "image-notice";
      notice.textContent = "图片暂时无法加载";
      figure.prepend(notice);
    }, { once: true });
    figure.append(image);
    if (block.caption) {
      const caption = document.createElement("figcaption");
      caption.textContent = block.caption;
      figure.append(caption);
    }
    return figure;
  };

  const renderBlocks = blocks => {
    const fragment = document.createDocumentFragment();
    blocks.forEach(block => {
      if (block.type === "text" && typeof block.text === "string") {
        fragment.append(renderText(block));
      } else if (block.type === "image" && /^assets\/uploads\/[a-f0-9]{32}\.(png|jpg|gif|webp)$/.test(block.src)) {
        fragment.append(renderImage(block));
      }
    });
    return fragment;
  };

  const renderTopicList = items => {
    const grid = document.createElement("div");
    grid.className = "topic-grid";
    items.forEach((item, index) => {
      const link = document.createElement("a");
      link.className = "topic-card";
      link.href = `post.html?s=${encodeURIComponent(section)}&id=${encodeURIComponent(item.id)}`;
      link.setAttribute("aria-label", item.title || "未命名主题");
      const number = document.createElement("span");
      number.className = "topic-index";
      number.textContent = String(index + 1).padStart(2, "0");
      const title = document.createElement("span");
      title.className = "topic-title";
      title.textContent = item.title || "未命名主题";
      link.append(number, title);
      grid.append(link);
    });
    frame.replaceChildren(grid);
    frame.classList.add("has-content", "has-topics");
  };

  const setupPager = (sectionKey, list, idx) => {
    const pager = document.querySelector(".post-pager");
    if (!pager) return;
    const prev = idx > 0 ? list[idx - 1] : null;
    const next = idx >= 0 && idx < list.length - 1 ? list[idx + 1] : null;
    if (!prev && !next) {
      pager.hidden = true;
      return;
    }
    const apply = (el, target) => {
      if (!el) return;
      const titleEl = el.querySelector(".pager-title");
      if (target) {
        el.classList.remove("is-disabled");
        el.removeAttribute("aria-disabled");
        el.href = `post.html?s=${encodeURIComponent(sectionKey)}&id=${encodeURIComponent(target.id)}`;
        if (titleEl) titleEl.textContent = target.title || "未命名主题";
      } else {
        el.classList.add("is-disabled");
        el.setAttribute("aria-disabled", "true");
        el.removeAttribute("href");
        if (titleEl) titleEl.textContent = "—";
      }
    };
    apply(pager.querySelector(".pager-prev"), prev);
    apply(pager.querySelector(".pager-next"), next);
    pager.hidden = false;
  };

  const renderPost = (item, list = [], idx = -1) => {
    document.title = `${item.title || "未命名主题"} · 个人网站`;
    const back = document.querySelector(".back-link");
    if (back) back.href = `${section}.html`;
    const heading = document.querySelector("[data-post-title]");
    if (heading) heading.textContent = item.title || "未命名主题";
    const subtitle = document.querySelector("[data-post-subtitle]");
    if (subtitle) subtitle.textContent = item.publishedAt ? String(item.publishedAt).slice(0, 10) : "";
    frame.replaceChildren(renderBlocks(item.blocks || []));
    frame.classList.add("has-content");
    if (!(item.blocks || []).length) {
      showState("这条内容暂时没有正文");
    }
    setupPager(section, list, idx);
  };

  const load = async () => {
    try {
      const params = new URLSearchParams(window.location.search);
      if (mode === "post") {
        section = params.get("s") || section;
        frame.dataset.section = section;
      }
      const response = await fetch(`../data/public.json?v=${Date.now()}`, { cache: "no-store" });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const data = await response.json();
      const items = (data?.sections?.[section]?.items || []).filter(item => item.publishedAt);
      if (mode === "post") {
        const id = params.get("id");
        const idx = items.findIndex(entry => entry.id === id);
        const item = idx >= 0 ? items[idx] : null;
        if (!item) {
          showState("未找到这条内容，它可能已被删除或尚未发布。", true);
          return;
        }
        renderPost(item, items, idx);
        return;
      }
      if (!items.length) {
        showState("暂无内容");
        return;
      }
      renderTopicList(items);
    } catch (error) {
      showState("内容暂时无法加载，请稍后刷新。", true);
      console.error("Content loading failed:", error);
    }
  };

  load();
})();
