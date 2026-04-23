const DATA_URLS = {
  zh: "./tag.zh.json",
  en: "./tag.json",
};

const POSTER_LIMIT = 9;
const DOWNLOAD_SIZE = {
  width: 1200,
  height: 1500,
};

const UI_TEXT = {
  zh: {
    all: "全部",
    empty: "没有找到匹配的标签。",
    loadError: "数据加载失败，请通过本地服务器打开页面。",
    close: "关闭",
    detail: "查看详情",
    languageAria: "切换为英文",
    searchPlaceholder: "搜索 tag 或 description",
    composerEyebrow: "Share Poster",
    composerTitle: "选择 9 个 tag 生成分享海报",
    posterModeTag: "仅显示 tag",
    posterModeTagDescription: "显示 tag + description",
    posterModeAria: "海报显示模式",
    clearSelected: "清空已选",
    downloadPoster: "生成分享图",
    posterModeShortTag: "仅标题",
    posterModeShortTagDescription: "含说明",
    selectedReady: "已选满 9/9，点击生成分享图即可查看全屏预览。",
    selectedEmpty: "从下方挑选 9 个 tag 组成你的 9 宫格海报。再次点击已选 tag 可移除。",
    selectedProgress: (count) => `已选 ${count}/9，再选 ${POSTER_LIMIT - count} 个即可生成分享图。`,
    posterCaption: "构成你人生的9个标签",
    emptySlot: "待选择",
    posterPreviewTitle: "生成分享图",
    posterPreviewAlt: "分享海报预览",
  },
  en: {
    all: "All",
    empty: "No matching tags found.",
    loadError: "Failed to load data. Open this page through a local server.",
    close: "Close",
    detail: "View details",
    languageAria: "Switch to Simplified Chinese",
    searchPlaceholder: "Search tag or description",
    composerEyebrow: "Share Poster",
    composerTitle: "Pick 9 tags and export a share poster",
    posterModeTag: "Tag only",
    posterModeTagDescription: "Tag + description",
    posterModeAria: "Poster display mode",
    clearSelected: "Clear",
    downloadPoster: "Preview poster",
    posterModeShortTag: "Only",
    posterModeShortTagDescription: "With Description",
    selectedReady: "9/9 selected. Tap preview poster to open it full screen.",
    selectedEmpty: "Choose 9 tags below to build a shareable 3x3 poster. Click a selected tag again to remove it.",
    selectedProgress: (count) => `${count}/9 selected. Pick ${POSTER_LIMIT - count} more to preview your poster.`,
    posterCaption: "The 9 tags that shape your life",
    emptySlot: "Pick one",
    posterPreviewTitle: "Poster Preview",
    posterPreviewAlt: "Poster preview",
  },
};

const CATEGORY_LABELS = {
  zh: {
    "My Kinks": "癖好",
    "My Hobbies": "爱好",
    "My Personality": "个性",
    "My Other Tags": "其他标签",
  },
  en: {
    "My Kinks": "My Kinks",
    "My Hobbies": "My Hobbies",
    "My Personality": "My Personality",
    "My Other Tags": "My Other Tags",
  },
};

const state = {
  language: "zh",
  activeCategory: "all",
  query: "",
  raw: {},
  items: [],
  activeItem: null,
  activeCardRect: null,
  selectedIds: [],
  posterMode: "tag-description",
};

const els = {
  html: document.documentElement,
  grid: document.getElementById("tagGrid"),
  tabs: document.getElementById("categoryTabs"),
  searchInput: document.getElementById("searchInput"),
  selectedStrip: document.getElementById("selectedStrip"),
  selectionStatus: document.getElementById("selectionStatus"),
  posterPreview: document.getElementById("posterPreview"),
  posterModeToggle: document.getElementById("posterModeToggle"),
  modeTagOnly: document.getElementById("modeTagOnly"),
  modeTagDescription: document.getElementById("modeTagDescription"),
  clearSelected: document.getElementById("clearSelected"),
  downloadPoster: document.getElementById("downloadPoster"),
  modalLayer: document.getElementById("modalLayer"),
  modalBackdrop: document.getElementById("modalBackdrop"),
  detailCard: document.getElementById("detailCard"),
  detailHero: document.getElementById("detailHero"),
  detailCategory: document.getElementById("detailCategory"),
  detailTitle: document.getElementById("detailTitle"),
  detailDescription: document.getElementById("detailDescription"),
  closeButton: document.getElementById("closeButton"),
  posterModalLayer: document.getElementById("posterModalLayer"),
  posterModalBackdrop: document.getElementById("posterModalBackdrop"),
  posterModalCard: document.getElementById("posterModalCard"),
  posterModalTitle: document.getElementById("posterModalTitle"),
  posterModalImage: document.getElementById("posterModalImage"),
  posterModalClose: document.getElementById("posterModalClose"),
};

async function init() {
  bindEvents();

  try {
    const [zh, en] = await Promise.all([
      fetchJson(DATA_URLS.zh),
      fetchJson(DATA_URLS.en),
    ]);

    const primaryZh = zh || en;
    const primaryEn = en || zh;

    if (!primaryZh && !primaryEn) {
      throw new Error("No tag data available.");
    }

    state.raw = {
      zh: primaryZh,
      en: primaryEn,
    };

    render();
  } catch (error) {
    console.error(error);
    els.grid.innerHTML = `<div class="empty-state">${UI_TEXT[state.language].loadError}</div>`;
  }
}

function bindEvents() {
  els.searchInput.addEventListener("input", () => {
    state.query = els.searchInput.value.trim().toLowerCase();
    render();
  });

  els.tabs.addEventListener("click", (event) => {
    const button = event.target.closest(".tab-button");
    if (!button) return;

    state.activeCategory = button.dataset.category;
    render();
  });

  els.grid.addEventListener("click", (event) => {
    const detailButton = event.target.closest('[data-action="detail"]');
    if (detailButton) {
      const item = getItemById(detailButton.dataset.id);
      const card = detailButton.closest(".tag-card");
      if (item && card) openDetail(item, card);
      return;
    }

    const toggleButton = event.target.closest('[data-action="toggle"]');
    if (!toggleButton) return;

    toggleSelection(toggleButton.dataset.id);
  });

  els.selectedStrip.addEventListener("click", (event) => {
    const pill = event.target.closest(".selected-pill");
    if (!pill) return;

    toggleSelection(pill.dataset.id);
  });

  els.posterModeToggle.addEventListener("click", (event) => {
    const button = event.target.closest(".mode-button");
    if (!button) return;

    state.posterMode = button.dataset.mode;
    renderSelectionPanel();
  });

  els.clearSelected.addEventListener("click", () => {
    state.selectedIds = [];
    render();
  });

  els.downloadPoster.addEventListener("click", () => {
    handlePosterPreview().catch((error) => {
      console.error(error);
    });
  });

  els.modalBackdrop.addEventListener("click", closeDetail);
  els.closeButton.addEventListener("click", closeDetail);
  els.posterModalBackdrop.addEventListener("click", closePosterPreview);
  els.posterModalClose.addEventListener("click", closePosterPreview);

  window.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && els.modalLayer.classList.contains("is-open")) {
      closeDetail();
    }

    if (event.key === "Escape" && els.posterModalLayer.classList.contains("is-open")) {
      closePosterPreview();
    }
  });
}

async function fetchJson(url) {
  try {
    const response = await fetch(url);
    if (!response.ok) return null;
    return await response.json();
  } catch (error) {
    return null;
  }
}

function render() {
  const data = state.raw[state.language] || state.raw.zh || state.raw.en;
  if (!data) return;

  state.items = flattenData(data);
  state.selectedIds = state.selectedIds.filter((id) => getItemById(id));

  const categories = Object.keys(data);
  if (state.activeCategory !== "all" && !categories.includes(state.activeCategory)) {
    state.activeCategory = "all";
  }

  updateLanguageText();
  renderTabs(categories);
  renderCards(filterItems(state.items));
  renderSelectionPanel();
}

function filterItems(items) {
  return items.filter((item) => {
    const categoryMatches =
      state.activeCategory === "all" || item.category === state.activeCategory;
    const queryMatches =
      !state.query ||
      item.tag.toLowerCase().includes(state.query) ||
      item.description.toLowerCase().includes(state.query);

    return categoryMatches && queryMatches;
  });
}

function flattenData(data) {
  return Object.entries(data).flatMap(([category, tags]) =>
    tags.map((item, index) => ({
      ...item,
      id: `${category}-${index}-${item.tag}`,
      index,
      category,
    })),
  );
}

function updateLanguageText() {
  const copy = UI_TEXT[state.language];

  els.html.lang = state.language === "zh" ? "zh-CN" : "en";

  document.querySelectorAll("[data-i18n]").forEach((node) => {
    node.textContent = copy[node.dataset.i18n];
  });

  document.querySelectorAll("[data-i18n-placeholder]").forEach((node) => {
    node.placeholder = copy[node.dataset.i18nPlaceholder];
  });

  els.closeButton.setAttribute("aria-label", copy.close);
  els.modalBackdrop.setAttribute("aria-label", copy.close);
  els.posterModeToggle.setAttribute("aria-label", copy.posterModeAria);
  els.posterModalBackdrop.setAttribute("aria-label", copy.close);
  els.posterModalClose.setAttribute("aria-label", copy.close);
  els.posterModalTitle.textContent = copy.posterPreviewTitle;
  els.posterModalImage.alt = copy.posterPreviewAlt;
}

function renderTabs(categories) {
  const allTabs = ["all", ...categories];

  els.tabs.innerHTML = allTabs
    .map((category) => {
      const label =
        category === "all" ? UI_TEXT[state.language].all : getCategoryLabel(category);
      const active = category === state.activeCategory;

      return `<button class="tab-button" type="button" data-category="${escapeAttr(
        category,
      )}" aria-pressed="${active}">${escapeHtml(label)}</button>`;
    })
    .join("");
}

function renderCards(items) {
  if (!items.length) {
    els.grid.innerHTML = `<div class="empty-state">${UI_TEXT[state.language].empty}</div>`;
    return;
  }

  els.grid.innerHTML = items
    .map((item) => {
      const selectedIndex = state.selectedIds.indexOf(item.id);
      const isSelected = selectedIndex >= 0;
      const isLocked = !isSelected && state.selectedIds.length >= POSTER_LIMIT;

      return `
        <article class="tag-card ${isSelected ? "is-selected" : ""} ${isLocked ? "is-locked" : ""}">
          <button
            class="tag-select"
            type="button"
            data-action="toggle"
            data-id="${escapeAttr(item.id)}"
            aria-disabled="${isLocked}"
          >
            <span class="card-badge">${isSelected ? String(selectedIndex + 1).padStart(2, "0") : "+"}</span>
            <div class="poster" aria-hidden="true">
              <span class="poster-mark"></span>
              <span class="poster-title">${escapeHtml(item.tag)}</span>
            </div>
            <div class="card-copy">
              <span class="card-category">${escapeHtml(getCategoryLabel(item.category))}</span>
              <p class="card-description">${escapeHtml(item.description)}</p>
            </div>
          </button>
          <button
            class="card-detail-button"
            type="button"
            data-action="detail"
            data-id="${escapeAttr(item.id)}"
            aria-label="${escapeAttr(UI_TEXT[state.language].detail)}"
            title="${escapeAttr(UI_TEXT[state.language].detail)}"
          >
            i
          </button>
        </article>
      `;
    })
    .join("");
}

function renderSelectionPanel() {
  const selectedItems = state.selectedIds.map((id) => getItemById(id)).filter(Boolean);
  const copy = UI_TEXT[state.language];

  els.selectionStatus.textContent = getSelectionStatusCopy(selectedItems.length);
  els.clearSelected.disabled = !selectedItems.length;
  els.downloadPoster.disabled = selectedItems.length !== POSTER_LIMIT;

  els.modeTagOnly.setAttribute("aria-pressed", String(state.posterMode === "tag"));
  els.modeTagDescription.setAttribute(
    "aria-pressed",
    String(state.posterMode === "tag-description"),
  );

  els.selectedStrip.innerHTML = Array.from({ length: POSTER_LIMIT }, (_, index) => {
    const item = selectedItems[index];

    if (!item) {
      return `
        <div class="selected-slot" aria-hidden="true">
          <span class="slot-index">${String(index + 1).padStart(2, "0")}</span>
          <span>${escapeHtml(copy.emptySlot)}</span>
        </div>
      `;
    }

    return `
      <button class="selected-pill" type="button" data-id="${escapeAttr(item.id)}">
        <span class="pill-index">${String(index + 1).padStart(2, "0")}</span>
        <span>${escapeHtml(item.tag)}</span>
        <span class="pill-remove">×</span>
      </button>
    `;
  }).join("");

  els.posterPreview.innerHTML = `
    <article class="share-poster" data-mode="${escapeAttr(state.posterMode)}">
      <header class="share-poster-head">
        <div class="share-poster-brand">
          <span>Homo</span>
          <span>Tag</span>
        </div>
      </header>
      <div class="share-grid">
        ${Array.from({ length: POSTER_LIMIT }, (_, index) => {
          const item = selectedItems[index];
          if (!item) {
            return `
              <div class="share-cell is-empty">
                <span class="share-cell-index">${String(index + 1).padStart(2, "0")}</span>
              </div>
            `;
          }

          return `
            <div class="share-cell">
              <span class="share-cell-index">${String(index + 1).padStart(2, "0")}</span>
              <p class="share-cell-tag">${escapeHtml(item.tag)}</p>
              ${
                state.posterMode === "tag-description"
                  ? `<p class="share-cell-description">${escapeHtml(item.description)}</p>`
                  : ""
              }
            </div>
          `;
        }).join("")}
      </div>
      <footer class="share-poster-foot">${escapeHtml(copy.posterCaption)}</footer>
    </article>
  `;
}

function toggleSelection(id) {
  const selectedIndex = state.selectedIds.indexOf(id);

  if (selectedIndex >= 0) {
    state.selectedIds.splice(selectedIndex, 1);
    render();
    return;
  }

  if (state.selectedIds.length >= POSTER_LIMIT) {
    nudgeSelectionStatus();
    return;
  }

  state.selectedIds.push(id);
  render();
}

function openDetail(item, sourceCard) {
  state.activeItem = item;
  state.activeCardRect = sourceCard.getBoundingClientRect();

  els.detailCategory.textContent = getCategoryLabel(item.category);
  els.detailTitle.textContent = item.tag;
  els.detailDescription.textContent = item.description;

  document.body.classList.add("modal-open");
  els.modalLayer.classList.add("is-open");
  els.modalLayer.setAttribute("aria-hidden", "false");

  requestAnimationFrame(() => {
    const targetRect = els.detailCard.getBoundingClientRect();
    const source = state.activeCardRect;
    const deltaX = source.left - targetRect.left;
    const deltaY = source.top - targetRect.top;
    const scaleX = source.width / targetRect.width;
    const scaleY = source.height / targetRect.height;

    els.modalBackdrop.animate([{ opacity: 0 }, { opacity: 1 }], {
      duration: 260,
      easing: "ease-out",
      fill: "forwards",
    });

    els.detailCard.animate(
      [
        {
          transform: `translate(${deltaX}px, ${deltaY}px) scale(${scaleX}, ${scaleY})`,
          borderRadius: "10px",
          opacity: 0.82,
        },
        {
          transform: "translate(0, 0) scale(1, 1)",
          borderRadius: "12px",
          opacity: 1,
        },
      ],
      {
        duration: 360,
        easing: "cubic-bezier(.2, .8, .2, 1)",
        fill: "both",
      },
    );

    els.detailCard.focus({ preventScroll: true });
  });
}

function closeDetail() {
  if (!els.modalLayer.classList.contains("is-open")) return;

  const targetRect = els.detailCard.getBoundingClientRect();
  const source = state.activeCardRect || targetRect;
  const deltaX = source.left - targetRect.left;
  const deltaY = source.top - targetRect.top;
  const scaleX = source.width / targetRect.width;
  const scaleY = source.height / targetRect.height;

  const backdropAnimation = els.modalBackdrop.animate([{ opacity: 1 }, { opacity: 0 }], {
    duration: 180,
    easing: "ease-in",
    fill: "forwards",
  });

  const cardAnimation = els.detailCard.animate(
    [
      {
        transform: "translate(0, 0) scale(1, 1)",
        opacity: 1,
      },
      {
        transform: `translate(${deltaX}px, ${deltaY}px) scale(${scaleX}, ${scaleY})`,
        opacity: 0.4,
      },
    ],
    {
      duration: 220,
      easing: "cubic-bezier(.4, 0, 1, 1)",
      fill: "both",
    },
  );

  Promise.allSettled([backdropAnimation.finished, cardAnimation.finished]).then(() => {
    els.modalLayer.classList.remove("is-open");
    els.modalLayer.setAttribute("aria-hidden", "true");
    document.body.classList.remove("modal-open");
    els.detailCard.getAnimations().forEach((animation) => animation.cancel());
    els.modalBackdrop.getAnimations().forEach((animation) => animation.cancel());
    state.activeItem = null;
    state.activeCardRect = null;
  });
}

async function handlePosterPreview() {
  const selectedItems = state.selectedIds.map((id) => getItemById(id)).filter(Boolean);
  if (selectedItems.length !== POSTER_LIMIT) return;

  const canvas = document.createElement("canvas");
  canvas.width = DOWNLOAD_SIZE.width;
  canvas.height = DOWNLOAD_SIZE.height;

  drawPosterToCanvas(canvas, selectedItems);
  const imageUrl = canvas.toDataURL("image/png");
  openPosterPreview(imageUrl);
}

function openPosterPreview(imageUrl) {
  els.posterModalImage.src = imageUrl;
  document.body.classList.add("modal-open");
  els.posterModalLayer.classList.add("is-open");
  els.posterModalLayer.setAttribute("aria-hidden", "false");

  requestAnimationFrame(() => {
    els.posterModalCard.animate(
      [
        {
          transform: "translateY(20px) scale(0.97)",
          opacity: 0,
        },
        {
          transform: "translateY(0) scale(1)",
          opacity: 1,
        },
      ],
      {
        duration: 240,
        easing: "cubic-bezier(.2, .8, .2, 1)",
        fill: "both",
      },
    );

    els.posterModalCard.focus({ preventScroll: true });
  });
}

function closePosterPreview() {
  if (!els.posterModalLayer.classList.contains("is-open")) return;

  const backdropAnimation = els.posterModalBackdrop.animate([{ opacity: 1 }, { opacity: 0 }], {
    duration: 180,
    easing: "ease-in",
    fill: "forwards",
  });

  const cardAnimation = els.posterModalCard.animate(
    [
      {
        transform: "translateY(0) scale(1)",
        opacity: 1,
      },
      {
        transform: "translateY(20px) scale(0.97)",
        opacity: 0,
      },
    ],
    {
      duration: 180,
      easing: "ease-in",
      fill: "both",
    },
  );

  Promise.allSettled([backdropAnimation.finished, cardAnimation.finished]).then(() => {
    els.posterModalLayer.classList.remove("is-open");
    els.posterModalLayer.setAttribute("aria-hidden", "true");
    document.body.classList.remove("modal-open");
    els.posterModalCard.getAnimations().forEach((animation) => animation.cancel());
    els.posterModalBackdrop.getAnimations().forEach((animation) => animation.cancel());
    els.posterModalImage.removeAttribute("src");
  });
}

function drawPosterToCanvas(canvas, items) {
  const ctx = canvas.getContext("2d");
  const { width, height } = canvas;
  const paddingX = 72;
  const paddingTop = 72;
  const gridTop = 252;
  const gap = 22;
  const gridWidth = width - paddingX * 2;
  const cellSize = (gridWidth - gap * 2) / 3;
  const radius = 28;
  const footerY = gridTop + cellSize * 3 + gap * 2 + 68;

  ctx.fillStyle = "#0a0a0a";
  ctx.fillRect(0, 0, width, height);

  const bgGradient = ctx.createLinearGradient(0, 0, 0, height);
  bgGradient.addColorStop(0, "#090909");
  bgGradient.addColorStop(0.55, "#121212");
  bgGradient.addColorStop(1, "#060606");
  ctx.fillStyle = bgGradient;
  ctx.fillRect(0, 0, width, height);

  drawRadialGlow(ctx, width * 0.14, height * 0.08, 360, "rgba(137, 227, 58, 0.18)");
  drawRadialGlow(ctx, width * 0.86, height * 0.06, 320, "rgba(36, 211, 208, 0.15)");
  drawGridTexture(ctx, width, height);

  ctx.fillStyle = "#f4f4f4";
  ctx.font = "800 64px Inter, sans-serif";
  ctx.fillText("Homo", paddingX, paddingTop + 78);

  const tagLabelWidth = 120;
  const tagLabelHeight = 56;
  const tagLabelX = paddingX + 178;
  const tagLabelY = paddingTop + 33;
  roundRect(ctx, tagLabelX, tagLabelY, tagLabelWidth, tagLabelHeight, 18);
  ctx.fillStyle = "#ff9900";
  ctx.fill();
  ctx.fillStyle = "#050505";
  ctx.font = "800 34px Inter, sans-serif";
  ctx.fillText("Tag", tagLabelX + 28, tagLabelY + 38);

  ctx.fillStyle = "rgba(255, 255, 255, 0.62)";
  ctx.font = "500 18px Inter, sans-serif";
  const subline = UI_TEXT[state.language].posterCaption;
  ctx.fillText(subline, paddingX, paddingTop + 120);

  items.forEach((item, index) => {
    const col = index % 3;
    const row = Math.floor(index / 3);
    const x = paddingX + col * (cellSize + gap);
    const y = gridTop + row * (cellSize + gap);

    drawPosterCell(ctx, {
      x,
      y,
      size: cellSize,
      radius,
      index,
      item,
      mode: state.posterMode,
    });
  });

  ctx.fillStyle = "rgba(255, 255, 255, 0.62)";
  ctx.font = "500 20px Inter, sans-serif";
  const footerCopy =
    state.language === "zh"
      ? "Share your vibe."
      : "Share your vibe.";
  const footerWidth = ctx.measureText(footerCopy).width;
  ctx.fillText(footerCopy, width / 2 - footerWidth / 2, footerY);
}

function drawPosterCell(ctx, { x, y, size, radius, index, item, mode }) {
  const panelGradient = ctx.createLinearGradient(x, y, x, y + size);
  panelGradient.addColorStop(0, "rgba(255, 255, 255, 0.075)");
  panelGradient.addColorStop(1, "rgba(255, 255, 255, 0.02)");

  roundRect(ctx, x, y, size, size, radius);
  ctx.fillStyle = panelGradient;
  ctx.fill();

  roundRect(ctx, x, y, size, size, radius);
  ctx.strokeStyle = "rgba(255, 255, 255, 0.08)";
  ctx.lineWidth = 2;
  ctx.stroke();

  const badgeSize = 38;
  roundRect(ctx, x + 18, y + 18, badgeSize, badgeSize, badgeSize / 2);
  ctx.fillStyle = "rgba(255, 255, 255, 0.08)";
  ctx.fill();

  ctx.fillStyle = "rgba(255, 255, 255, 0.82)";
  ctx.font = "700 18px Inter, sans-serif";
  ctx.fillText(String(index + 1).padStart(2, "0"), x + 26, y + 43);

  const innerX = x + 22;
  const innerWidth = size - 44;
  const contentTop = y + 78;
  const contentBottom = y + size - 24;
  const tagY = y + 108;
  const tagFontSize = fitTextSize(ctx, item.tag.toUpperCase(), innerWidth, 50, 28);
  ctx.fillStyle = "#ffffff";
  ctx.font = `500 ${tagFontSize}px "Arial Narrow", Impact, sans-serif`;

  const tagLines = wrapText(ctx, item.tag.toUpperCase(), innerWidth, mode === "tag" ? 4 : 2);
  const tagLineHeight = tagFontSize * 0.9;
  let currentY = tagY;

  if (mode === "tag") {
    const totalHeight = tagLines.length * tagLineHeight;
    const contentHeight = contentBottom - contentTop;
    currentY = contentTop + Math.max((contentHeight - totalHeight) / 2, 6) + tagFontSize * 0.78;
  }

  tagLines.forEach((line) => {
    ctx.fillText(line, innerX, currentY);
    currentY += tagLineHeight;
  });

  if (mode !== "tag") {
    ctx.fillStyle = "rgba(255, 255, 255, 0.78)";
    ctx.font = "500 22px Inter, sans-serif";
    const descriptionLines = wrapText(ctx, item.description, innerWidth, 7);
    const descriptionLineHeight = 29;
    let descriptionY = Math.max(currentY + 18, y + 192);

    descriptionLines.forEach((line) => {
      ctx.fillText(line, innerX, descriptionY);
      descriptionY += descriptionLineHeight;
    });
  }
}

function drawGridTexture(ctx, width, height) {
  ctx.save();
  ctx.strokeStyle = "rgba(255, 255, 255, 0.03)";
  ctx.lineWidth = 1;

  for (let x = 0; x <= width; x += 42) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, height);
    ctx.stroke();
  }

  for (let y = 0; y <= height; y += 36) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(width, y);
    ctx.stroke();
  }

  ctx.restore();
}

function drawRadialGlow(ctx, x, y, radius, color) {
  const gradient = ctx.createRadialGradient(x, y, 0, x, y, radius);
  gradient.addColorStop(0, color);
  gradient.addColorStop(1, "rgba(0, 0, 0, 0)");
  ctx.fillStyle = gradient;
  ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
}

function wrapText(ctx, text, maxWidth, maxLines) {
  const chars = Array.from(String(text || ""));
  const lines = [];
  let current = "";

  chars.forEach((char) => {
    const test = current + char;
    if (ctx.measureText(test).width <= maxWidth) {
      current = test;
      return;
    }

    if (current) {
      lines.push(current);
      current = char;
    } else {
      lines.push(char);
      current = "";
    }
  });

  if (current) lines.push(current);

  if (lines.length <= maxLines) return lines;

  const limited = lines.slice(0, maxLines);
  let lastLine = limited[maxLines - 1];

  while (lastLine.length && ctx.measureText(`${lastLine}...`).width > maxWidth) {
    lastLine = lastLine.slice(0, -1);
  }

  limited[maxLines - 1] = `${lastLine}...`;
  return limited;
}

function fitTextSize(ctx, text, maxWidth, maxSize, minSize) {
  for (let size = maxSize; size >= minSize; size -= 2) {
    ctx.font = `500 ${size}px "Arial Narrow", Impact, sans-serif`;
    if (ctx.measureText(text).width <= maxWidth) {
      return size;
    }
  }

  return minSize;
}

function roundRect(ctx, x, y, width, height, radius) {
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + width - radius, y);
  ctx.quadraticCurveTo(x + width, y, x + width, y + radius);
  ctx.lineTo(x + width, y + height - radius);
  ctx.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
  ctx.lineTo(x + radius, y + height);
  ctx.quadraticCurveTo(x, y + height, x, y + height - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

function nudgeSelectionStatus() {
  els.selectionStatus.animate(
    [
      { transform: "translateX(0)", color: "#f2f2f2" },
      { transform: "translateX(-6px)", color: "#ffffff" },
      { transform: "translateX(6px)", color: "#ffffff" },
      { transform: "translateX(0)", color: "#f2f2f2" },
    ],
    {
      duration: 260,
      easing: "ease-out",
    },
  );
}

function getSelectionStatusCopy(count) {
  const copy = UI_TEXT[state.language];

  if (count === POSTER_LIMIT) return copy.selectedReady;
  if (count === 0) return copy.selectedEmpty;
  return copy.selectedProgress(count);
}

function getPosterModeLabel() {
  return state.posterMode === "tag"
    ? UI_TEXT[state.language].posterModeShortTag
    : UI_TEXT[state.language].posterModeShortTagDescription;
}

function getItemById(id) {
  return state.items.find((item) => item.id === id);
}

function getCategoryLabel(category) {
  return CATEGORY_LABELS[state.language][category] || category;
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function escapeAttr(value) {
  return escapeHtml(value).replaceAll("`", "&#096;");
}

init();
