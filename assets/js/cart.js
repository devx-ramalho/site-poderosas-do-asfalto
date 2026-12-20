(function () {
  const STORAGE_KEY = 'poderosas_cart_v1';

  const formatBRL = (value) =>
    Number(value || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

  const escapeHTML = (str) =>
    String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');

  const getCart = () => {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
      return Array.isArray(saved) ? saved : [];
    } catch {
      return [];
    }
  };

  const saveCart = (items) => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    renderCart();
  };

  const showToast = (msg) => {
    const el = document.getElementById('appToast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('is-visible');
    clearTimeout(showToast._timer);
    showToast._timer = setTimeout(() => el.classList.remove('is-visible'), 2200);
  };

  const addItem = (productId, size) => {
    const produtos = window.PODEROSAS_DATA?.produtos || [];
    const prod = produtos.find((p) => p.id === productId);
    if (!prod || !prod.disponivel) return;

    const chosenSize = size || prod.tamanhos[0] || 'Único';
    const items = getCart();
    const existing = items.find((i) => i.id === productId && i.size === chosenSize);

    if (existing) {
      existing.qty += 1;
    } else {
      items.push({
        id: prod.id,
        nome: prod.nome,
        preco: prod.preco,
        size: chosenSize,
        imagem: prod.imagem,
        qty: 1
      });
    }

    saveCart(items);
    showToast(`${prod.nome} (${chosenSize}) na sacola`);
  };

  const updateQty = (index, delta) => {
    const items = getCart();
    if (!items[index]) return;
    items[index].qty += delta;
    if (items[index].qty <= 0) items.splice(index, 1);
    saveCart(items);
  };

  const removeItem = (index) => {
    const items = getCart();
    items.splice(index, 1);
    saveCart(items);
  };

  const clearCart = () => {
    saveCart([]);
    showToast('Sacola esvaziada');
  };

  const buildWhatsappMessage = (items) => {
    const nome = (document.getElementById('buyerName')?.value || '').trim();
    const obs = (document.getElementById('buyerNotes')?.value || '').trim();
    const total = items.reduce((sum, item) => sum + item.preco * item.qty, 0);

    const linhas = [
      'Olá! Vim pelo site das Poderosas do Asfalto e quero fechar este pedido:',
      ''
    ];

    items.forEach((item) => {
      linhas.push(`• ${item.qty}x ${item.nome} — Tam: ${item.size} (${formatBRL(item.preco * item.qty)})`);
    });

    linhas.push('');
    linhas.push(`Total estimado: ${formatBRL(total)}`);
    if (nome) linhas.push(`Nome: ${nome}`);
    if (obs) linhas.push(`Obs.: ${obs}`);
    linhas.push('');
    linhas.push('Pode confirmar disponibilidade, Pix e retirada/entrega?');

    return linhas.join('\n');
  };

  const finishOrder = () => {
    const items = getCart();
    if (!items.length) {
      showToast('Adicione pelo menos um item primeiro.');
      return;
    }

    const numero = (window.PODEROSAS_DATA?.config?.whatsappNumero || '').replace(/\D/g, '');
    if (!numero || numero === '5513999999999') {
      showToast('Configure o WhatsApp oficial em assets/js/data/config.js');
      return;
    }

    const url = `https://wa.me/${numero}?text=${encodeURIComponent(buildWhatsappMessage(items))}`;
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  const renderCart = () => {
    const container = document.getElementById('cartItemsContainer');
    const badge = document.getElementById('cartBadge');
    const subtotalEl = document.getElementById('cartSubtotal');
    const items = getCart();

    const totalQty = items.reduce((sum, item) => sum + item.qty, 0);
    const totalValue = items.reduce((sum, item) => sum + item.preco * item.qty, 0);

    if (badge) {
      badge.textContent = String(totalQty);
      badge.classList.toggle('d-none', totalQty === 0);
    }

    if (subtotalEl) {
      subtotalEl.textContent = formatBRL(totalValue);
    }

    if (!container) return;

    if (!items.length) {
      container.innerHTML = `
        <div class="py-5 text-center text-muted-light">
          <p class="mb-2 fw-semibold">Sua sacola está vazia.</p>
          <p class="small mb-0">Escolha uma camiseta ou kit para montar o pedido.</p>
        </div>
      `;
      return;
    }

    container.innerHTML = items
      .map(
        (item, index) => `
          <div class="cart-item-row">
            <img src="${escapeHTML(item.imagem)}" alt="${escapeHTML(item.nome)}" class="cart-thumb" onerror="this.style.visibility='hidden'">
            <div>
              <div class="d-flex justify-content-between gap-2">
                <strong class="small text-uppercase">${escapeHTML(item.nome)}</strong>
                <button type="button" class="btn-close btn-close-white btn-sm" data-cart-remove="${index}" aria-label="Remover item"></button>
              </div>
              <p class="small text-muted-light mb-2">Tam: ${escapeHTML(item.size)} · ${formatBRL(item.preco)}</p>
              <div class="d-flex align-items-center justify-content-between">
                <div class="d-flex align-items-center gap-2">
                  <button type="button" class="qty-btn" data-cart-qty="${index}" data-delta="-1" aria-label="Diminuir">-</button>
                  <span class="fw-bold small">${item.qty}</span>
                  <button type="button" class="qty-btn" data-cart-qty="${index}" data-delta="1" aria-label="Aumentar">+</button>
                </div>
                <strong class="small">${formatBRL(item.preco * item.qty)}</strong>
              </div>
            </div>
          </div>
        `
      )
      .join('');
  };

  document.addEventListener('DOMContentLoaded', () => {
    renderCart();

    document.getElementById('cartItemsContainer')?.addEventListener('click', (e) => {
      const qtyBtn = e.target.closest('[data-cart-qty]');
      if (qtyBtn) {
        updateQty(Number(qtyBtn.dataset.cartQty), Number(qtyBtn.dataset.delta));
        return;
      }
      const removeBtn = e.target.closest('[data-cart-remove]');
      if (removeBtn) {
        removeItem(Number(removeBtn.dataset.cartRemove));
      }
    });

    document.getElementById('btnFinishOrder')?.addEventListener('click', finishOrder);
    document.getElementById('btnClearCart')?.addEventListener('click', clearCart);
  });

  window.PoderosasCart = { addItem, showToast };
})();
