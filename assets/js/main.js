(function () {
  const data = window.PODEROSAS_DATA || {};
  const config = data.config || {};

  const formatBRL = (value) =>
    Number(value || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

  const escapeHTML = (str) =>
    String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');

  const whatsappLink = (msg) => {
    const numero = (config.whatsappNumero || '').replace(/\D/g, '');
    return numero ? `https://wa.me/${numero}?text=${encodeURIComponent(msg)}` : '#';
  };

  /* ---------- Preenche links globais ---------- */
  const initLinks = () => {
    const igAlbum = document.getElementById('btnInstagramAlbum');
    if (igAlbum && config.instagramUrl) igAlbum.href = config.instagramUrl;

    const meetingAddress = document.getElementById('meetingAddressText');
    if (meetingAddress && config.pontoEncontro) meetingAddress.textContent = config.pontoEncontro;

    const meetingMap = document.getElementById('meetingMapLink');
    if (meetingMap && config.mapaUrl) meetingMap.href = config.mapaUrl;

    const waHref = whatsappLink('Olá! Vim pelo site das Poderosas do Asfalto e queria tirar uma dúvida.');
    ['btnWhatsappComoComprar', 'btnWhatsappFooter'].forEach((id) => {
      const el = document.getElementById(id);
      if (el) el.href = waHref;
    });

    const igHandle = document.getElementById('footerIgHandle');
    if (igHandle && config.instagramHandle) {
      igHandle.textContent = `${config.instagramHandle} · São Vicente/SP`;
    }

    const yearEl = document.getElementById('footerYear');
    if (yearEl) yearEl.textContent = String(new Date().getFullYear());
  };

  /* ---------- Eventos ---------- */
  const renderEventos = () => {
    const container = document.getElementById('eventosContainer');
    const eventos = data.eventos || [];
    if (!container) return;

    container.innerHTML = eventos
      .map((ev) => {
        const href = ev.ctaUrl || whatsappLink(`Olá! Quero saber sobre ${ev.titulo}`);
        const targetAttr = ev.isInternal ? '' : 'target="_blank" rel="noopener noreferrer"';
        const promoBadge = ev.seloPromo
          ? `<span class="promo-pill">${escapeHTML(ev.seloPromo)}</span>`
          : '';
        const oldPrice = ev.valorAntigo
          ? `<span class="price-old">${escapeHTML(ev.valorAntigo)}</span>`
          : '';

        return `
          <div class="col-12 col-md-6" data-reveal>
            <article class="event-card">
              <div class="event-img-wrap position-relative" data-label="${escapeHTML(ev.labelFallback || ev.titulo)}">
                ${promoBadge}
                <img src="${escapeHTML(ev.imagem)}" alt="${escapeHTML(ev.titulo)}" loading="lazy" onerror="this.parentElement.classList.add('is-missing')">
              </div>
              <div class="event-body">
                <p class="event-meta">${escapeHTML(ev.data)} · ${escapeHTML(ev.local)}</p>
                <h3 class="event-title">${escapeHTML(ev.titulo)}</h3>
                <p class="small text-muted-light mb-3">${escapeHTML(ev.descricao)}</p>
                <div class="mt-auto d-flex flex-wrap align-items-center justify-content-between gap-2 pt-2 border-top-subtle">
                  <div>
                    ${oldPrice}
                    <span class="event-price d-block">${escapeHTML(ev.valorTexto)}</span>
                  </div>
                  <a href="${escapeHTML(href)}" ${targetAttr} class="btn-outline-white btn-sm">
                    ${escapeHTML(ev.ctaTexto)}
                  </a>
                </div>
              </div>
            </article>
          </div>
        `;
      })
      .join('');
  };

  /* ---------- Produtos + filtro ---------- */
  const renderProdutos = (filtro = 'todos') => {
    const grid = document.getElementById('productsGrid');
    const produtos = (data.produtos || []).filter(
      (p) => filtro === 'todos' || p.categoria === filtro
    );
    if (!grid) return;

    if (!produtos.length) {
      grid.innerHTML = `<div class="col-12"><p class="text-muted-light">Nenhum item nesta categoria no momento.</p></div>`;
      return;
    }

    grid.innerHTML = produtos
      .map((prod) => {
        const defaultSize = prod.tamanhos?.includes('M') ? 'M' : prod.tamanhos?.[0] || 'Único';
        const sizesHtml = (prod.tamanhos || ['Único'])
          .map(
            (tam) => `
              <button
                type="button"
                class="size-btn ${tam === defaultSize ? 'is-active' : ''}"
                data-size="${escapeHTML(tam)}"
              >${escapeHTML(tam)}</button>
            `
          )
          .join('');

        const promoBadge = prod.selo
          ? `<span class="promo-pill">${escapeHTML(prod.selo)}</span>`
          : '';
        const oldPrice = prod.precoOriginal
          ? `<span class="price-old d-block text-end">${formatBRL(prod.precoOriginal)}</span>`
          : '';

        return `
          <div class="col-12 col-sm-6 col-lg-4">
            <article class="product-card ${prod.emPromocao ? 'product-card--promo' : ''}" data-product-id="${escapeHTML(prod.id)}" data-selected-size="${escapeHTML(defaultSize)}">
              <div class="product-img-wrap position-relative" data-label="${escapeHTML(prod.labelFallback || prod.nome)}">
                ${promoBadge}
                <img src="${escapeHTML(prod.imagem)}" alt="${escapeHTML(prod.nome)}" loading="lazy" onerror="this.parentElement.classList.add('is-missing')">
              </div>
              <div class="product-body">
                <div class="d-flex justify-content-between align-items-start gap-2 mb-2">
                  <h3 class="product-title mb-0">${escapeHTML(prod.nome)}</h3>
                  <div class="text-end">
                    ${oldPrice}
                    <span class="product-price">${formatBRL(prod.preco)}</span>
                  </div>
                </div>
                <p class="small text-muted-light mb-3">${escapeHTML(prod.descricao)}</p>
                <div class="mt-auto">
                  <p class="small text-uppercase text-muted-light fw-bold mb-1">Tamanho</p>
                  <div class="size-picker mb-3">${sizesHtml}</div>
                  <button
                    type="button"
                    class="btn-pink w-100"
                    data-add-cart="${escapeHTML(prod.id)}"
                    ${prod.disponivel ? '' : 'disabled'}
                  >
                    ${prod.disponivel ? 'Adicionar à sacola' : 'Esgotado'}
                  </button>
                </div>
              </div>
            </article>
          </div>
        `;
      })
      .join('');
  };


  /* ---------- Álbum + Lightbox ---------- */
  const renderAlbum = () => {
    const grid = document.getElementById('albumGrid');
    const fotos = data.album || [];
    if (!grid) return;

    grid.innerHTML = fotos
      .map(
        (foto, idx) => `
          <button
            type="button"
            class="album-item ${foto.destaque ? 'is-featured' : ''}"
            data-album-idx="${idx}"
            data-label="${escapeHTML(foto.legenda)}"
            aria-label="Abrir foto: ${escapeHTML(foto.legenda)}"
          >
            <img src="${escapeHTML(foto.src)}" alt="${escapeHTML(foto.legenda)}" loading="lazy" onerror="this.parentElement.classList.add('is-missing')">
          </button>
        `
      )
      .join('');

    const modalEl = document.getElementById('albumLightbox');
    const lightboxImg = document.getElementById('lightboxImg');
    const modal = modalEl && window.bootstrap ? new window.bootstrap.Modal(modalEl) : null;

    grid.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-album-idx]');
      if (!btn || btn.classList.contains('is-missing') || !modal) return;
      const item = fotos[Number(btn.dataset.albumIdx)];
      if (!item) return;
      lightboxImg.src = item.src;
      lightboxImg.alt = item.legenda;
      modal.show();
    });
  };

  /* ---------- Parceiros (sem cards) ---------- */
    /* ---------- Parceiros (em loop contínuo) ---------- */
  const renderParceiros = () => {
    const strip = document.getElementById('parceirosStrip');
    const parceiros = data.parceiros || [];
    if (!strip || !parceiros.length) return;

    const makeItems = () =>
      parceiros
        .map((p) => {
          const inner = p.logo
            ? `<img src="${escapeHTML(p.logo)}" alt="${escapeHTML(p.nome)}" class="sponsor-logo">`
            : escapeHTML(p.nome);
          return p.url
            ? `<a href="${escapeHTML(p.url)}" target="_blank" rel="noopener noreferrer" class="sponsor-item">${inner}</a>`
            : `<span class="sponsor-item">${inner}</span>`;
        })
        .join('');

    // Duplica a lista para o loop infinito não dar salto/espaço vazio
    const html = makeItems();
    strip.innerHTML = `<div class="sponsor-track">${html}${html}</div>`;
  };


  /* ---------- Parallax leve na GPU (mobile-friendly) ---------- */
  const initParallax = () => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const targets = Array.from(document.querySelectorAll('[data-parallax]'));
    if (!targets.length) return;

    let ticking = false;

    const update = () => {
      const vh = window.innerHeight;
      const scrollY = window.scrollY;

      targets.forEach((el) => {
        const speed = Number(el.dataset.parallax || 0);
        const mode = el.dataset.parallaxMode;

        if (mode === 'hero') {
          if (scrollY <= vh * 1.2) {
            const offset = Math.round(scrollY * speed * 10) / 10;
            el.style.setProperty('--parallax-y', `${offset}px`);
          }
          return;
        }

        const rect = el.getBoundingClientRect();
        if (rect.bottom < -60 || rect.top > vh + 60) return;
        const delta = rect.top + rect.height / 2 - vh / 2;
        const clamped = Math.max(-28, Math.min(28, delta * speed));
        el.style.setProperty('--parallax-y', `${clamped.toFixed(1)}px`);
      });

      ticking = false;
    };

    const onScroll = () => {
      if (!ticking) {
        ticking = true;
        window.requestAnimationFrame(update);
      }
    };

    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
  };

  /* ---------- Reveal suave no scroll ---------- */
  const initReveal = () => {
    const items = document.querySelectorAll('[data-reveal]');
    if (!items.length) return;

    if (!('IntersectionObserver' in window) || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      items.forEach((el) => el.classList.add('is-visible'));
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.14 }
    );

    items.forEach((el) => observer.observe(el));
  };

  /* ---------- Menu mobile: fecha primeiro, depois faz o scroll ---------- */
  const initMobileNav = () => {
    const mobileMenuEl = document.getElementById('mobileMenu');
    if (!mobileMenuEl) return;

    const behavior = window.matchMedia('(prefers-reduced-motion: reduce)').matches
      ? 'auto'
      : 'smooth';

    mobileMenuEl.querySelectorAll('.mobile-nav a[href^="#"]').forEach((link) => {
      link.addEventListener('click', (e) => {
        const href = link.getAttribute('href');
        const target = href ? document.querySelector(href) : null;
        if (!target) return;

        e.preventDefault();

        const goToSection = () => {
          if (href === '#inicio') {
            window.scrollTo({ top: 0, behavior });
          } else {
            target.scrollIntoView({ behavior, block: 'start' });
          }
          try {
            window.history.replaceState(null, '', href);
          } catch {
            // ignora caso aberto direto via file://
          }
        };

        if (window.bootstrap && mobileMenuEl.classList.contains('show')) {
          mobileMenuEl.addEventListener('hidden.bs.offcanvas', goToSection, { once: true });
          window.bootstrap.Offcanvas.getOrCreateInstance(mobileMenuEl).hide();
        } else {
          goToSection();
        }
      });
    });

    // Troca limpa entre menu mobile e sacola
    document.getElementById('btnOpenCartFromMenu')?.addEventListener('click', () => {
      const cartEl = document.getElementById('cartDrawer');
      if (!cartEl || !window.bootstrap) return;

      mobileMenuEl.addEventListener(
        'hidden.bs.offcanvas',
        () => window.bootstrap.Offcanvas.getOrCreateInstance(cartEl).show(),
        { once: true }
      );
      window.bootstrap.Offcanvas.getOrCreateInstance(mobileMenuEl).hide();
    });
  };



  /* ---------- Inicialização ---------- */
  document.addEventListener('DOMContentLoaded', () => {
    initLinks();
    renderEventos();
    renderProdutos('todos');
    renderAlbum();
    renderParceiros();
    initReveal();
    initParallax();
    initMobileNav();

    // Dispara coreografia de entrada do Hero após primeiro paint
    window.requestAnimationFrame(() => document.body.classList.add('is-loaded'));

    // Filtros da loja
    document.getElementById('productFilters')?.addEventListener('click', (e) => {
      const btn = e.target.closest('.filter-btn');
      if (!btn) return;
      document.querySelectorAll('.filter-btn').forEach((b) => b.classList.remove('is-active'));
      btn.classList.add('is-active');
      renderProdutos(btn.dataset.filter);
    });

    // Seleção de tamanho e botão Adicionar
    document.getElementById('productsGrid')?.addEventListener('click', (e) => {
      const sizeBtn = e.target.closest('.size-btn');
      if (sizeBtn) {
        const card = sizeBtn.closest('.product-card');
        card.querySelectorAll('.size-btn').forEach((b) => b.classList.remove('is-active'));
        sizeBtn.classList.add('is-active');
        card.dataset.selectedSize = sizeBtn.dataset.size;
        return;
      }

      const addBtn = e.target.closest('[data-add-cart]');
      if (addBtn) {
        const card = addBtn.closest('.product-card');
        window.PoderosasCart?.addItem(addBtn.dataset.addCart, card?.dataset.selectedSize);
      }
    });
  });
})();