(() => {
  const docCards = Array.from(document.querySelectorAll(".doc-card"));
  const docCountEl = document.getElementById("docCount");
  const emptySearchEl = document.getElementById("emptySearch");
  const categoryPills = Array.from(document.querySelectorAll(".pill"));

  const pdfFrame = document.getElementById("pdfFrame");
  const pdfCanvasViewer = document.getElementById("pdfCanvasViewer");
  const pdfPages = document.getElementById("pdfPages");
  const pdfPageInfo = document.getElementById("pdfPageInfo");
  const zoomOutBtn = document.getElementById("zoomOutBtn");
  const zoomInBtn = document.getElementById("zoomInBtn");
  const zoomLevel = document.getElementById("zoomLevel");
  const mobilePdfFallback = document.getElementById("mobilePdfFallback");
  const mobileOpenBtn = document.getElementById("mobileOpenBtn");
  const mobileDownloadBtn = document.getElementById("mobileDownloadBtn");

  const viewerPanel = document.getElementById("viewerPanel");
  const viewerTitle = document.getElementById("viewerTitle");
  const viewerSubtitle = document.getElementById("viewerSubtitle");
  const openTabBtn = document.getElementById("openTabBtn");
  const downloadBtn = document.getElementById("downloadBtn");
  const fullscreenBtn = document.getElementById("fullscreenBtn");

  const themeToggle = document.getElementById("themeToggle");
  const sidebarToggle = document.getElementById("sidebarToggle");
  const sidebarCloseBtn = document.getElementById("sidebarCloseBtn");
  const sidebarBackdrop = document.getElementById("sidebarBackdrop");
  const workspace = document.getElementById("workspace");
  const sidebar = document.getElementById("sidebar");

  const mobileQuery = window.matchMedia("(max-width: 900px)");
  const coarsePointerQuery = window.matchMedia("(pointer: coarse)");

  const PDFJS_URL = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js";
  const PDFJS_WORKER_URL = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js";

  let activeCategory = "Umum";
  let pdfJsPromise = null;
  let currentPdfDoc = null;
  let currentPdfSrc = "";
  let currentZoom = 1;
  let renderToken = 0;

  function isMobileDevice() {
    return mobileQuery.matches || coarsePointerQuery.matches;
  }

  function loadPdfJs() {
    if (window.pdfjsLib) {
      window.pdfjsLib.GlobalWorkerOptions.workerSrc = PDFJS_WORKER_URL;
      return Promise.resolve(window.pdfjsLib);
    }
    if (pdfJsPromise) return pdfJsPromise;

    pdfJsPromise = new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = PDFJS_URL;
      script.async = true;
      script.onload = () => {
        if (window.pdfjsLib) {
          window.pdfjsLib.GlobalWorkerOptions.workerSrc = PDFJS_WORKER_URL;
          resolve(window.pdfjsLib);
        } else {
          reject(new Error("PDF.js gagal dimuat"));
        }
      };
      script.onerror = () => reject(new Error("Gagal memuat PDF.js"));
      document.head.appendChild(script);
    });

    return pdfJsPromise;
  }

  async function renderPdfPages(pdfDoc, token) {
    pdfPages.innerHTML = "";
    const containerWidth = Math.max(pdfPages.clientWidth - 24, 260);
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    for (let pageNum = 1; pageNum <= pdfDoc.numPages; pageNum += 1) {
      if (token !== renderToken) return;

      const page = await pdfDoc.getPage(pageNum);
      if (token !== renderToken) return;

      const unscaledViewport = page.getViewport({ scale: 1 });
      const fitScale = (containerWidth / unscaledViewport.width) * currentZoom;
      const viewport = page.getViewport({ scale: fitScale });

      const canvas = document.createElement("canvas");
      canvas.className = "pdf-page-canvas";
      canvas.width = Math.floor(viewport.width * dpr);
      canvas.height = Math.floor(viewport.height * dpr);
      canvas.style.width = `${Math.floor(viewport.width)}px`;
      canvas.style.height = `${Math.floor(viewport.height)}px`;

      pdfPages.appendChild(canvas);

      const ctx = canvas.getContext("2d");
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      await page.render({ canvasContext: ctx, viewport }).promise;
    }
  }

  async function renderWithPdfJs(src) {
    const token = ++renderToken;
    pdfFrame.hidden = true;
    mobilePdfFallback.hidden = true;
    pdfCanvasViewer.hidden = false;
    pdfPageInfo.textContent = "Memuat PDF...";
    pdfPages.innerHTML = '<div class="pdf-canvas-status">Sedang membuka dokumen PDF...</div>';

    try {
      const pdfjs = await loadPdfJs();
      if (token !== renderToken) return;

      const loadingTask = pdfjs.getDocument(encodeURI(src));
      const pdfDoc = await loadingTask.promise;
      if (token !== renderToken) return;

      currentPdfDoc = pdfDoc;
      pdfPageInfo.textContent = `${pdfDoc.numPages} halaman`;
      zoomLevel.textContent = `${Math.round(currentZoom * 100)}%`;
      await renderPdfPages(pdfDoc, token);
    } catch {
      if (token !== renderToken) return;
      currentPdfDoc = null;
      pdfCanvasViewer.hidden = true;
      pdfFrame.hidden = false;
      pdfFrame.src = src;
      mobilePdfFallback.hidden = false;
    }
  }

  function showPdf({ src, title, subtitle, downloadName }) {
    currentPdfSrc = src;
    viewerTitle.textContent = title;
    viewerSubtitle.textContent = subtitle;

    openTabBtn.href = src;
    downloadBtn.href = src;
    mobileOpenBtn.href = src;
    mobileDownloadBtn.href = src;
    if (downloadName) {
      downloadBtn.setAttribute("download", downloadName);
      mobileDownloadBtn.setAttribute("download", downloadName);
    } else {
      downloadBtn.setAttribute("download", "");
      mobileDownloadBtn.setAttribute("download", "");
    }

    if (isMobileDevice() && window.location.protocol !== "file:") {
      renderWithPdfJs(src);
      return;
    }

    renderToken += 1;
    currentPdfDoc = null;
    pdfCanvasViewer.hidden = true;
    pdfFrame.hidden = false;
    pdfFrame.src = src;
    mobilePdfFallback.hidden = !isMobileDevice();
  }

  zoomOutBtn.addEventListener("click", () => {
    if (!currentPdfDoc || currentZoom <= 0.75) return;
    currentZoom = Math.max(0.75, currentZoom - 0.25);
    zoomLevel.textContent = `${Math.round(currentZoom * 100)}%`;
    renderPdfPages(currentPdfDoc, ++renderToken);
  });

  zoomInBtn.addEventListener("click", () => {
    if (!currentPdfDoc || currentZoom >= 2.25) return;
    currentZoom = Math.min(2.25, currentZoom + 0.25);
    zoomLevel.textContent = `${Math.round(currentZoom * 100)}%`;
    renderPdfPages(currentPdfDoc, ++renderToken);
  });

  function selectCard(card) {
    docCards.forEach((item) => item.classList.remove("active"));
    card.classList.add("active");

    const href = card.getAttribute("href");
    const title = card.dataset.title || card.querySelector(".doc-title")?.textContent || "Dokumen PDF";
    const fileName = href.split("/").pop();

    showPdf({
      src: href,
      title,
      subtitle: href,
      downloadName: fileName,
    });

    if (mobileQuery.matches) {
      closeMobileDrawer();
    }
  }

  // Tangani klik pada link PDF
  docCards.forEach((card) => {
    card.addEventListener("click", (event) => {
      // Biarkan Ctrl/Cmd+Klik atau klik tengah tetap membuka di tab baru
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.button === 1) {
        return;
      }
      event.preventDefault();
      selectCard(card);
    });
  });

  // Filter berdasarkan kategori
  function applyFilters() {
    let visibleCount = 0;

    docCards.forEach((card) => {
      const category = (card.dataset.category || "").trim();
      const isVisible = activeCategory === "Semua" || category === activeCategory;

      card.style.display = isVisible ? "flex" : "none";
      if (isVisible) visibleCount += 1;
    });

    docCountEl.textContent = `${visibleCount} dokumen`;
    emptySearchEl.hidden = visibleCount > 0;
  }

  applyFilters();

  categoryPills.forEach((pill) => {
    pill.addEventListener("click", () => {
      const clickedCategory = pill.dataset.category || "Semua";
      const isAlreadyActive = pill.classList.contains("active");

      categoryPills.forEach((btn) => btn.classList.remove("active"));

      if (isAlreadyActive) {
        activeCategory = "Semua";
      } else {
        pill.classList.add("active");
        activeCategory = clickedCategory;
      }

      applyFilters();
    });
  });

  // Tombol Layar Penuh
  fullscreenBtn.addEventListener("click", async () => {
    try {
      if (!document.fullscreenElement) {
        await viewerPanel.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      // Abaikan jika browser membatasi Fullscreen API
    }
  });

  // Pengaturan Tema Terang / Gelap
  const savedTheme = localStorage.getItem("pdf-portal-theme");
  const prefersDark = window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches;
  const initialTheme = savedTheme || (prefersDark ? "dark" : "light");
  document.documentElement.setAttribute("data-theme", initialTheme);

  themeToggle.addEventListener("click", () => {
    const current = document.documentElement.getAttribute("data-theme");
    const next = current === "dark" ? "light" : "dark";
    document.documentElement.setAttribute("data-theme", next);
    localStorage.setItem("pdf-portal-theme", next);
  });

  // Tombol Show / Hide Sidebar Kiri & Drawer Mobile
  function syncSidebarState() {
    if (mobileQuery.matches) {
      workspace.classList.remove("sidebar-hidden");
      const drawerOpen = workspace.classList.contains("mobile-drawer-open");
      sidebarBackdrop.hidden = !drawerOpen;
      sidebarToggle.setAttribute("aria-expanded", String(drawerOpen));
      sidebarToggle.setAttribute("title", drawerOpen ? "Tutup daftar PDF" : "Buka daftar PDF");
      sidebar.setAttribute("aria-hidden", String(!drawerOpen));
      sidebar.inert = !drawerOpen;
      return;
    }

    workspace.classList.remove("mobile-drawer-open");
    sidebarBackdrop.hidden = true;
    const hidden = localStorage.getItem("pdf-portal-sidebar-hidden") === "true";
    workspace.classList.toggle("sidebar-hidden", hidden);
    sidebarToggle.setAttribute("aria-expanded", String(!hidden));
    sidebarToggle.setAttribute("title", hidden ? "Tampilkan sidebar" : "Sembunyikan sidebar");
    sidebar.setAttribute("aria-hidden", String(hidden));
    sidebar.inert = hidden;
  }

  function closeMobileDrawer() {
    if (!workspace.classList.contains("mobile-drawer-open")) return;
    workspace.classList.remove("mobile-drawer-open");
    syncSidebarState();
  }

  syncSidebarState();

  sidebarToggle.addEventListener("click", () => {
    if (mobileQuery.matches) {
      workspace.classList.toggle("mobile-drawer-open");
      syncSidebarState();
      return;
    }

    const nextHidden = !workspace.classList.contains("sidebar-hidden");
    localStorage.setItem("pdf-portal-sidebar-hidden", String(nextHidden));
    syncSidebarState();
  });

  sidebarCloseBtn.addEventListener("click", closeMobileDrawer);
  sidebarBackdrop.addEventListener("click", closeMobileDrawer);

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && mobileQuery.matches) {
      closeMobileDrawer();
    }
  });

  mobileQuery.addEventListener("change", () => {
    syncSidebarState();
    if (currentPdfSrc) {
      showPdf({
        src: currentPdfSrc,
        title: viewerTitle.textContent,
        subtitle: viewerSubtitle.textContent,
        downloadName: downloadBtn.getAttribute("download"),
      });
    }
  });

  // Muat dokumen aktif awal (agar langsung tampil di HP maupun desktop)
  const initialCard = document.querySelector(".doc-card.active") || docCards[0];
  if (initialCard) {
    selectCard(initialCard);
  }
})();
