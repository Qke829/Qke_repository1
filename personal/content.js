(() => {
  "use strict";
  const frame = document.querySelector(".content-frame[data-section]");
  if (!frame) return;
  const section = frame.dataset.section;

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

  const renderText = block => {
    const paragraph = document.createElement("p");
    paragraph.className = "content-text";
    paragraph.textContent = block.text;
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

  const load = async () => {
    try {
      const response = await fetch(`../data/content.json?v=${Date.now()}`, { cache: "no-store" });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const data = await response.json();
      const blocks = data?.sections?.[section]?.blocks;
      if (!Array.isArray(blocks)) throw new Error("内容数据格式不正确");
      if (!blocks.length) {
        showState("暂无内容");
        return;
      }
      const fragment = document.createDocumentFragment();
      blocks.forEach(block => {
        if (block.type === "text" && typeof block.text === "string") {
          fragment.append(renderText(block));
        } else if (block.type === "image" && /^assets\/uploads\/[a-f0-9]{32}\.(png|jpg|gif|webp)$/.test(block.src)) {
          fragment.append(renderImage(block));
        }
      });
      frame.replaceChildren(fragment);
      frame.classList.add("has-content");
    } catch (error) {
      showState("内容暂时无法加载，请稍后刷新。", true);
      console.error("Content loading failed:", error);
    }
  };

  load();
})();
