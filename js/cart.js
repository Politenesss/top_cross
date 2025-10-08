document.addEventListener('DOMContentLoaded', async function() {
    await ensureAuth();
    await renderCart();
    document.getElementById('checkoutBtn').addEventListener('click', onCheckout);
});

async function ensureAuth() {
    try {
        const me = await AuthAPI.getCurrentUser();
        if (!me || !me.success) {
            try { ApiUtils.showNotification('Войдите, чтобы оформить заказ', 'error'); } catch (_) {}
            setTimeout(() => { window.location.href = 'login.html'; }, 800);
        }
    } catch (_) {
        setTimeout(() => { window.location.href = 'login.html'; }, 800);
    }
}

async function renderCart() {
    const wrap = document.getElementById('cartContainer');
    wrap.innerHTML = 'Загрузка...';
    try {
        const res = await CartAPI.getCart();
        if (!res.success) { wrap.textContent = 'Ошибка загрузки корзины'; return; }
        const cart = res.data;
        if (!cart.items || !cart.items.length) {
            wrap.innerHTML = '<div>Корзина пуста</div>';
            return;
        }
        wrap.innerHTML = [
            '<div style="display:grid; grid-template-columns: 1fr auto auto auto; gap:12px;">',
            '<div style="font-weight:600;">Товар</div>',
            '<div style="font-weight:600;">Цена</div>',
            '<div style="font-weight:600;">Кол-во</div>',
            '<div style="font-weight:600;">Сумма</div>',
            cart.items.map(it => renderRow(it)).join(''),
            `<div style="grid-column: 1 / -1; text-align:right; font-weight:700; margin-top:8px;">Итого: ${ApiUtils.formatPrice(cart.total)}</div>`,
            '</div>'
        ].join('');
        bindQtyHandlers();
    } catch (e) {
        wrap.textContent = 'Ошибка';
    }
}

function renderRow(it) {
    return `
        <div style="display:contents" data-id="${it.id}">
            <div>
                <div style="font-weight:600;">${it.name}</div>
                <div style="color:#666; font-size:0.9rem;">${it.brand_name || ''}</div>
            </div>
            <div>${ApiUtils.formatPrice(it.price)}</div>
            <div>
                <input type="number" class="qty" value="${it.quantity}" min="1" style="width:72px; padding:6px 8px; border:2px solid #e5e7eb; border-radius:10px;">
            </div>
            <div>${ApiUtils.formatPrice(it.subtotal)}</div>
        </div>
    `;
}

function bindQtyHandlers() {
    document.querySelectorAll('#cartContainer .qty').forEach(input => input.addEventListener('change', async function() {
        const row = this.closest('div[style="display:contents"]');
        const id = row ? row.getAttribute('data-id') : null;
        let qty = parseInt(this.value) || 1;
        if (qty < 1) qty = 1;
        this.value = qty;
        try {
            await CartAPI.updateCartItem(id, qty);
            await renderCart();
        } catch (e) { ApiUtils.handleError(e); }
    }));
}

async function onCheckout() {
    const address = (document.getElementById('shippingAddress').value || '').trim();
    const notes = (document.getElementById('orderNotes').value || '').trim();
    try {
        const res = await CartAPI.checkout(address, notes);
        if (res && res.success) {
            ApiUtils.showNotification('Заказ оформлен', 'success');
            setTimeout(() => { window.location.href = 'index.html'; }, 800);
        } else {
            ApiUtils.showNotification('Не удалось оформить заказ', 'error');
        }
    } catch (e) {
        ApiUtils.handleError(e);
    }
}



