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

  const renderImage = block => {
    const figure = document.createElement("figure");
    figure.className = "content-figure";
    const image = document.createElement("img");
    image.className = "content-image";
    image.src = "../" + block.src.split("/").map(encodeURIComponent).join("/");
    image.alt = block.alt || "";
    image.loading = "lazy";
    image.decoding = "async";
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

  const renderPost = item => {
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
        const item = items.find(entry => entry.id === id);
        if (!item) {
          showState("未找到这条内容，它可能已被删除或尚未发布。", true);
          return;
        }
        renderPost(item);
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
