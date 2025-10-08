document.addEventListener('DOMContentLoaded', async function() {
    // Гейт по ролям: временно только user_id=1
    try {
        const me = await AuthAPI.getCurrentUser();
        if (!me.success || !me.data || me.data.id !== 1) {
            alert('Доступ запрещен');
            window.location.href = 'index.html';
            return;
        }
    } catch (_) {
        window.location.href = 'login.html';
        return;
    }

    const tabProducts = document.getElementById('tabProducts');
    const tabOrders = document.getElementById('tabOrders');
    const tabBrands = document.getElementById('tabBrands');
    const sectionProducts = document.getElementById('sectionProducts');
    const sectionOrders = document.getElementById('sectionOrders');
    const sectionBrands = document.getElementById('sectionBrands');

    tabProducts.addEventListener('click', () => {
        sectionProducts.style.display = '';
        sectionOrders.style.display = 'none';
        loadProducts();
    });
    tabOrders.addEventListener('click', () => {
        sectionProducts.style.display = 'none';
        sectionOrders.style.display = '';
        loadOrders();
    });
    if (tabBrands) {
        tabBrands.addEventListener('click', () => {
            sectionProducts.style.display = 'none';
            sectionOrders.style.display = 'none';
            sectionBrands.style.display = '';
            loadBrands();
        });
    }

    document.getElementById('btnNewProduct').addEventListener('click', () => openProductModal());
    document.getElementById('modalClose').addEventListener('click', closeModal);

    loadProducts();
});

async function loadProducts() {
    const list = document.getElementById('productsList');
    list.innerHTML = 'Загрузка...';
    try {
        const res = await ProductsAPI.getProducts({ limit: 100 });
        if (!res.success) { list.textContent = 'Ошибка загрузки'; return; }
        list.innerHTML = res.data.map(p => renderProductRow(p)).join('');
        bindProductRowEvents();
    } catch (e) { list.textContent = 'Ошибка'; }
}

async function loadBrands() {
    const list = document.getElementById('brandsList');
    list.textContent = 'Загрузка...';
    try {
        const res = await ProductsAPI.getBrands();
        if (!res.success) { list.textContent = 'Ошибка'; return; }
        list.innerHTML = res.data.map(b => `
            <div class="brand-row" data-id="${b.id}" style="display:grid; grid-template-columns: 1fr auto; gap:12px; align-items:center; padding:10px 0; border-bottom:1px solid #eee;">
                <div>
                    <div style="font-weight:600;">${b.name}</div>
                </div>
                <div style="display:flex; gap:8px;">
                    <button class="btn-secondary btn-del-brand">Удалить</button>
                </div>
            </div>
        `).join('');
        document.querySelectorAll('.btn-del-brand').forEach(btn => btn.addEventListener('click', async function() {
            const id = this.closest('.brand-row').dataset.id;
            if (!confirm('Удалить бренд?')) return;
            try { await AdminAPI.deleteBrand(id); await loadBrands(); } catch(e){ alert('Ошибка удаления'); }
        }));
    } catch (e) { list.textContent = 'Ошибка'; }
}

document.addEventListener('click', function(e){
    if (e.target && e.target.id === 'btnNewBrand') openBrandModal();
});

function openBrandModal() {
    const modal = document.getElementById('modal');
    const title = document.getElementById('modalTitle');
    const body = document.getElementById('modalBody');
    title.textContent = 'Новый бренд';
    body.innerHTML = `
        <div style="display:grid; grid-template-columns: 1fr; gap:12px;">
            <div>
                <label>Название бренда</label>
                <input id="bName" type="text" style="width:100%; padding:10px; border:2px solid #e5e7eb; border-radius:10px;">
            </div>
            <div>
                <label>Логотип (файл, необязательно)</label>
                <input id="bLogo" type="file" accept="image/*" style="width:100%; padding:10px; border:2px solid #e5e7eb; border-radius:10px;">
            </div>
        </div>
        <div style="display:flex; justify-content:flex-end; gap:10px; margin-top:16px;">
            <button id="modalSaveBrand" class="btn-primary">Сохранить</button>
        </div>
    `;
    document.getElementById('modalSaveBrand').onclick = async () => {
        const name = document.getElementById('bName').value.trim();
        const file = document.getElementById('bLogo').files[0];
        const fd = new FormData();
        fd.append('action', 'create_brand');
        fd.append('name', name);
        if (file) fd.append('logo', file);
        try { await AdminAPI.createBrand(fd); closeModal(); await loadBrands(); } catch(e){ alert('Ошибка сохранения'); }
    };
    modal.style.display = 'flex';
}

function renderProductRow(p) {
    const img = (p.images && p.images[0] && (p.images[0].image_path || p.images[0])) || p.image || 'images/product1.jpg';
    const price = ApiUtils.formatPrice(p.price || 0);
    return `
        <div class="product-row" data-id="${p.id}" style="display:grid; grid-template-columns: 72px 1fr auto auto; gap:12px; align-items:center; padding:10px 0; border-bottom:1px solid #eee;">
            <div style="width:72px; height:72px; background:#f8f9fa; border-radius:8px; display:flex; align-items:center; justify-content:center; overflow:hidden;">
                <img src="${img}" alt="${p.name}" style="max-width:100%; max-height:100%; object-fit:contain;">
            </div>
            <div>
                <div style="font-weight:600;">${p.name}</div>
                <div style="color:#666; font-size:0.9rem;">${p.brand_name || ''}</div>
            </div>
            <div style="font-weight:600;">${price}</div>
            <div style="display:flex; gap:8px;">
                <button class="btn-secondary btn-edit">Редактировать</button>
                <button class="btn-secondary btn-delete">Удалить</button>
            </div>
        </div>
    `;
}

function bindProductRowEvents() {
    document.querySelectorAll('.product-row .btn-edit').forEach(btn => btn.addEventListener('click', async function() {
        const id = this.closest('.product-row').dataset.id;
        try {
            const res = await ProductsAPI.getProduct(id);
            if (res.success) openProductModal(res.data);
        } catch (e) {}
    }));
    document.querySelectorAll('.product-row .btn-delete').forEach(btn => btn.addEventListener('click', async function() {
        const id = this.closest('.product-row').dataset.id;
        if (!confirm('Удалить товар?')) return;
        try {
            await AdminAPI.deleteProduct(id);
            await loadProducts();
        } catch (e) { alert('Ошибка удаления'); }
    }));
}

async function openProductModal(product) {
    const modal = document.getElementById('modal');
    const title = document.getElementById('modalTitle');
    const body = document.getElementById('modalBody');
    title.textContent = product ? 'Редактирование товара' : 'Новый товар';
    // Загрузим справочники
    let categories = [];
    let brands = [];
    try { const res = await ProductsAPI.getCategories(); if (res.success) categories = res.data || []; } catch (_) {}
    try { const res = await ProductsAPI.getBrands(); if (res.success) brands = res.data || []; } catch (_) {}

    const categoryOptions = [`<option value="">— выберите категорию —</option>`]
        .concat(categories.map(c => `<option value="${c.id}" ${product && product.category_id==c.id?'selected':''}>${c.name}</option>`))
        .join('');
    const brandOptions = [`<option value="">— выберите бренд —</option>`]
        .concat(brands.map(b => `<option value="${b.id}" ${product && product.brand_id==b.id?'selected':''}>${b.name}</option>`))
        .join('');

    body.innerHTML = `
        <div style="display:grid; grid-template-columns: 1fr 1fr; gap:12px;">
            <div>
                <label>Название</label>
                <input id="pName" type="text" style="width:100%; padding:10px; border:2px solid #e5e7eb; border-radius:10px;" value="${product ? (product.name || '') : ''}">
            </div>
            <div>
                <label>Цена</label>
                <input id="pPrice" type="number" step="0.01" min="0" style="width:100%; padding:10px; border:2px solid #e5e7eb; border-radius:10px;" value="${product ? (product.price || 0) : ''}">
            </div>
            <div style="grid-column: 1 / -1;">
                <label>Описание</label>
                <textarea id="pDesc" rows="3" style="width:100%; padding:10px; border:2px solid #e5e7eb; border-radius:10px;">${product ? (product.description || '') : ''}</textarea>
            </div>
            <div>
                <label>Категория</label>
                <select id="pCategoryId" style="width:100%; padding:10px; border:2px solid #e5e7eb; border-radius:10px;">${categoryOptions}</select>
            </div>
            <div>
                <label>Бренд</label>
                <select id="pBrandId" style="width:100%; padding:10px; border:2px solid #e5e7eb; border-radius:10px;">${brandOptions}</select>
            </div>
            <div style="grid-column: 1 / -1;">
                <label>Изображения (1–4 файла)</label>
                <input id="pImages" type="file" accept="image/*" multiple style="width:100%; padding:10px; border:2px solid #e5e7eb; border-radius:10px;">
                <div id="pImagesHint" style="color:#666; font-size:0.85rem; margin-top:6px;">Допустимо выбрать до 4 изображений. Первое станет основным.</div>
            </div>
        </div>
        <div style="display:flex; justify-content:flex-end; gap:10px; margin-top:16px;">
            <button id="modalSave" class="btn-primary">Сохранить</button>
        </div>
    `;
    document.getElementById('modalSave').onclick = async () => {
        const files = Array.from(document.getElementById('pImages').files || []);
        const fd = new FormData();
        fd.append('action', product && product.id ? 'update_product' : 'create_product');
        if (product && product.id) fd.append('id', String(product.id));
        fd.append('name', document.getElementById('pName').value.trim());
        fd.append('price', String(parseFloat(document.getElementById('pPrice').value || 0) || 0));
        fd.append('description', document.getElementById('pDesc').value.trim());
        const catId = parseInt(document.getElementById('pCategoryId').value || 0) || '';
        const brId = parseInt(document.getElementById('pBrandId').value || 0) || '';
        if (catId !== '') fd.append('category_id', String(catId));
        if (brId !== '') fd.append('brand_id', String(brId));
        files.slice(0,4).forEach((file, idx) => fd.append('images[]', file));

        try {
            await AdminAPI.saveProductForm(fd, !!(product && product.id));
            closeModal();
            await loadProducts();
        } catch (e) { alert('Ошибка сохранения'); }
    };
    modal.style.display = 'flex';
}

function closeModal() {
    document.getElementById('modal').style.display = 'none';
}

async function loadOrders() {
    const list = document.getElementById('ordersList');
    list.textContent = 'Загрузка...';
    try {
        const res = await AdminAPI.getOrders();
        if (!res.success) { list.textContent = 'Ошибка'; return; }
        list.innerHTML = res.data.map(o => renderOrderRow(o)).join('');
        bindOrderRowEvents();
    } catch (e) { list.textContent = 'Ошибка'; }
}

function renderOrderRow(o) {
    return `
        <div class="order-row" data-id="${o.id}" style="display:grid; grid-template-columns: 1fr auto auto; gap:12px; align-items:center; padding:10px 0; border-bottom:1px solid #eee;">
            <div>
                <div style="font-weight:600;">Заказ #${o.order_number || o.id}</div>
                <div style="color:#666; font-size:0.9rem;">Сумма: ${ApiUtils.formatPrice(o.total_amount || 0)}</div>
            </div>
            <div>
                <select class="order-status" style="padding:8px 10px; border:2px solid #e5e7eb; border-radius:10px;">
                    <option value="pending" ${o.status==='pending'?'selected':''}>На рассмотрении</option>
                    <option value="cancelled" ${o.status==='cancelled'?'selected':''}>Отклонен</option>
                    <option value="processing" ${o.status==='processing'?'selected':''}>Принят</option>
                </select>
            </div>
            <div>
                <button class="btn-primary btn-save-status">Сохранить</button>
            </div>
        </div>
    `;
}

function bindOrderRowEvents() {
    document.querySelectorAll('.order-row .btn-save-status').forEach(btn => btn.addEventListener('click', async function() {
        const row = this.closest('.order-row');
        const id = row.dataset.id;
        const status = row.querySelector('.order-status').value;
        try {
            await AdminAPI.updateOrderStatus(id, status);
            alert('Статус сохранен');
        } catch (e) { alert('Ошибка сохранения статуса'); }
    }));
}

class AdminAPI {
    static async createProduct(data) { return ApiClient.post('admin.php?action=create_product', data); }
    static async updateProduct(id, data) { return ApiClient.post('admin.php?action=update_product', { id, ...data }); }
    static async deleteProduct(id) { return ApiClient.post('admin.php?action=delete_product', { id }); }
    static async getOrders() { return ApiClient.get('admin.php', { action: 'orders' }); }
    static async updateOrderStatus(id, status) { return ApiClient.post('admin.php?action=update_order_status', { id, status }); }
    static async saveProductForm(formData, isUpdate) {
        const endpoint = isUpdate ? 'admin.php?action=update_product' : 'admin.php?action=create_product';
        return ApiClient.postForm(endpoint, formData);
    }
    static async createBrand(formData) { return ApiClient.postForm('admin.php?action=create_brand', formData); }
    static async deleteBrand(id) { return ApiClient.post('admin.php?action=delete_brand', { id }); }
}


