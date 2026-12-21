(function () {
  const STORAGE_KEY = 'poderosas_cart_v1';

    const LAST_PIX_KEY = 'poderosas_last_pix_v1';

  const saveLastPix = (orderData) => {
    try {
      localStorage.setItem(LAST_PIX_KEY, JSON.stringify({ ...orderData, savedAt: Date.now() }));
    } catch {
      // ignora erro de armazenamento
    }
    renderResumePixButton();
  };

  const getLastPix = () => {
    try {
      const saved = JSON.parse(localStorage.getItem(LAST_PIX_KEY) || 'null');
      if (!saved?.codigo) return null;
      const expirado = Date.now() - Number(saved.savedAt || 0) > 24 * 60 * 60 * 1000;
      if (expirado) {
        localStorage.removeItem(LAST_PIX_KEY);
        return null;
      }
      return saved;
    } catch {
      return null;
    }
  };

    const renderResumePixButton = () => {
    document.getElementById('resumePixBar')?.remove();
    const last = getLastPix();
    if (!last) return;

    const enviado = Boolean(last.comprovanteClicado);
    const corBorda = enviado ? '#22c55e' : '#e6007e';
    const corTitulo = enviado ? '#4ade80' : '#ff4da6';
    const titulo = enviado
      ? `Pedido enviado · ${escapeHTML(last.codigo)}`
      : `Pix pendente · ${escapeHTML(last.codigo)}`;
    const subtitulo = enviado
      ? 'Aguardando confirmação. Toque se precisar rever o QR Code'
      : 'Toque para reabrir QR Code e enviar comprovante';

    const bar = document.createElement('div');
    bar.id = 'resumePixBar';
    bar.style.cssText =
      `position:fixed;left:16px;right:16px;bottom:16px;z-index:1040;max-width:420px;margin:0 auto;` +
      `background:#1a1620;border:1px solid ${corBorda};border-radius:10px;padding:10px 12px;` +
      `display:flex;align-items:center;justify-content:space-between;gap:10px;box-shadow:0 8px 24px rgba(0,0,0,.55);`;

    bar.innerHTML = `
      <button type="button" id="btnResumePixOpen" style="background:none;border:0;color:#fff;text-align:left;padding:0;font-size:.86rem;line-height:1.2;flex:1;">
        <strong style="color:${corTitulo};display:block;">${titulo}</strong>
        <span>${subtitulo}</span>
      </button>
      <button type="button" id="btnResumePixClose" aria-label="Fechar aviso" style="background:none;border:0;color:#aaa;font-size:1.2rem;line-height:1;padding:0 4px;">×</button>
    `;

    document.body.appendChild(bar);

    bar.querySelector('#btnResumePixOpen')?.addEventListener('click', () => openPixModal(last));
    bar.querySelector('#btnResumePixClose')?.addEventListener('click', () => {
      localStorage.removeItem(LAST_PIX_KEY);
      bar.remove();
    });
  };


  const formatBRL = (value) =>
    Number(value || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

  const escapeHTML = (str) =>
    String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');

  const getSupabase = () => {
    const cfg = window.PODEROSAS_DATA?.config?.supabase;
    if (!cfg?.url || !cfg?.anonKey || cfg.url.includes('SEU-PROJETO') || cfg.anonKey.includes('COLE_')) {
      return null;
    }
    if (!window.supabase?.createClient) return null;
    if (!getSupabase._client) {
      getSupabase._client = window.supabase.createClient(cfg.url, cfg.anonKey);
    }
    return getSupabase._client;
  };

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
    showToast._timer = setTimeout(() => el.classList.remove('is-visible'), 2800);
  };

  const addItem = (productId, size) => {
    const produtos = window.PODEROSAS_DATA?.produtos || [];
    const prod = produtos.find((p) => p.id === productId);
    if (!prod || !prod.disponivel) return;

    const chosenSize = size || prod.tamanhos[0] || 'Único';
    const items = getCart();
    const existing = items.find((i) => i.id === productId && i.size === chosenSize);

    if (existing) existing.qty += 1;
    else {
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

  const buildReceiptWhatsappUrl = ({ codigo, valor_total, itens, nome, obs }) => {
    const numero = (window.PODEROSAS_DATA?.config?.whatsappNumero || '').replace(/\D/g, '');
    const linhas = [
      `Olá! Acabei de gerar o pedido *${codigo}* no site das Poderosas do Asfalto.`,
      '',
      ...itens.map((i) => `• ${i.qty}x ${i.nome} — Tam: ${i.size} (${formatBRL(i.subtotal)})`),
      '',
      `Valor no Pix: *${formatBRL(valor_total)}*`,
      `Nome: ${nome}`
    ];
    if (obs) linhas.push(`Obs.: ${obs}`);
    linhas.push('', 'Estou enviando o comprovante logo abaixo para confirmação!');
    return `https://wa.me/${numero}?text=${encodeURIComponent(linhas.join('\n'))}`;
  };

  const openPixModal = ({ codigo, txid, valor_total, itens, nome, obs }) => {
    const pixCfg = window.PODEROSAS_DATA?.config?.pix;
    if (!pixCfg?.chave || pixCfg.chave.includes('COLE_')) {
      showToast('Configure a chave Pix em assets/js/data/config.js');
      return;
    }

    const pixCode = window.PoderosasPix.buildPixPayload({
      chave: pixCfg.chave,
      nomeRecebedor: pixCfg.nomeRecebedor,
      cidade: pixCfg.cidade,
      valor: valor_total,
      txid
    });

    document.getElementById('pixOrderCode').textContent = codigo;
    document.getElementById('pixOrderCodeHint').textContent = codigo;
    document.getElementById('pixOrderTotal').textContent = formatBRL(valor_total);
    document.getElementById('pixCopyInput').value = pixCode;
    document.getElementById('btnSendReceiptWa').href = buildReceiptWhatsappUrl({
      codigo,
      valor_total,
      itens,
      nome,
      obs
    });

    const qrBox = document.getElementById('pixQrContainer');
    qrBox.innerHTML = '';
    if (window.QRCode) {
      new window.QRCode(qrBox, {
        text: pixCode,
        width: 210,
        height: 210,
        colorDark: '#0c0a0e',
        colorLight: '#ffffff',
        correctLevel: window.QRCode.CorrectLevel.M
      });
    } else {
      qrBox.innerHTML = '<p class="small text-dark p-3 mb-0">Use o código Copia e Cola abaixo.</p>';
    }

    const drawerEl = document.getElementById('cartDrawer');
    const modalEl = document.getElementById('pixCheckoutModal');

    const showModal = () => {
      window.bootstrap.Modal.getOrCreateInstance(modalEl).show();
    };

    if (drawerEl?.classList.contains('show') && window.bootstrap) {
      drawerEl.addEventListener('hidden.bs.offcanvas', showModal, { once: true });
      window.bootstrap.Offcanvas.getOrCreateInstance(drawerEl).hide();
    } else {
      showModal();
    }
  };

  const finishOrder = async () => {
    const items = getCart();
    if (!items.length) {
      showToast('Adicione pelo menos um item primeiro.');
      return;
    }

    const nome = (document.getElementById('buyerName')?.value || '').trim();
    const whatsapp = (document.getElementById('buyerWhatsapp')?.value || '').replace(/\D/g, '');
    const obs = (document.getElementById('buyerNotes')?.value || '').trim();

    if (nome.length < 2) {
      showToast('Informe seu nome para registrar o pedido.');
      document.getElementById('buyerName')?.focus();
      return;
    }

    if (whatsapp.length < 10 || whatsapp.length > 13) {
      showToast('Informe um WhatsApp válido com DDD.');
      document.getElementById('buyerWhatsapp')?.focus();
      return;
    }

    const sb = getSupabase();
    if (!sb) {
      showToast('Configure URL e anonKey do Supabase em config.js');
      return;
    }

    const btn = document.getElementById('btnFinishOrder');
    const originalText = btn.textContent;
    btn.disabled = true;
    btn.textContent = 'Registrando pedido...';

    try {
      const payloadItens = items.map((i) => ({ id: i.id, size: i.size, qty: i.qty }));
      const { data, error } = await sb.rpc('criar_pedido', {
        p_nome: nome,
        p_whatsapp: whatsapp,
        p_observacao: obs,
        p_itens: payloadItens
      });

      if (error || !data) throw error || new Error('Erro ao registrar pedido.');

            const pixOrderData = {
        codigo: data.codigo,
        txid: data.txid,
        valor_total: data.valor_total,
        itens: data.itens,
        nome,
        obs
      };

      saveCart([]);
      saveLastPix(pixOrderData);
      openPixModal(pixOrderData);

    } catch (err) {
      console.error(err);
      showToast('Não foi possível registrar agora. Tente novamente.');
    } finally {
      btn.disabled = false;
      btn.textContent = originalText;
    }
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

    if (subtotalEl) subtotalEl.textContent = formatBRL(totalValue);
    if (!container) return;

    if (!items.length) {
      container.innerHTML = `
        <div class="py-5 text-center text-muted-light">
          <p class="mb-2 fw-semibold">Sua sacola está vazia.</p>
          <p class="small mb-0">Escolha uma camiseta ou o Kit Carnaval por R$ 89,90 no Pix.</p>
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
    renderResumePixButton();


    document.getElementById('cartItemsContainer')?.addEventListener('click', (e) => {
      const qtyBtn = e.target.closest('[data-cart-qty]');
      if (qtyBtn) return updateQty(Number(qtyBtn.dataset.cartQty), Number(qtyBtn.dataset.delta));
      const removeBtn = e.target.closest('[data-cart-remove]');
      if (removeBtn) removeItem(Number(removeBtn.dataset.cartRemove));
    });

    document.getElementById('btnFinishOrder')?.addEventListener('click', finishOrder);
    document.getElementById('btnClearCart')?.addEventListener('click', clearCart);

    document.getElementById('btnCopyPix')?.addEventListener('click', async () => {
      const input = document.getElementById('pixCopyInput');
      if (!input?.value) return;
      try {
        await navigator.clipboard.writeText(input.value);
      } catch {
        input.select();
        document.execCommand('copy');
      }
      showToast('Código Pix copiado!');
    });

    document.getElementById('btnSendReceiptWa')?.addEventListener('click', () => {
      const last = getLastPix();
      if (last) {
        saveLastPix({ ...last, comprovanteClicado: true });
      }
      const modalEl = document.getElementById('pixCheckoutModal');
      if (modalEl && window.bootstrap) {
        window.bootstrap.Modal.getInstance(modalEl)?.hide();
      }
    });
  });

  window.PoderosasCart = { addItem, showToast };
})();