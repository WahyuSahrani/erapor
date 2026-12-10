(() => {
  const docCards = Array.from(document.querySelectorAll(".doc-card"));
  const docCountEl = document.getElementById("docCount");
  const emptySearchEl = document.getElementById("emptySearch");
  const categoryPills = Array.from(document.querySelectorAll(".pill"));

  const pdfFrame = document.getElementById("pdfFrame");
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

  let activeCategory = "Umum";

  function showPdf({ src, title, subtitle, downloadName }) {
    pdfFrame.src = src;
    viewerTitle.textContent = title;
    viewerSubtitle.textContent = subtitle;

    openTabBtn.href = src;
    downloadBtn.href = src;
    if (downloadName) {
      downloadBtn.setAttribute("download", downloadName);
    } else {
      downloadBtn.setAttribute("download", "");
    }
  }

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

  mobileQuery.addEventListener("change", syncSidebarState);
})();
