// Динамический каталог: загрузка из БД через PHP API
(function() {
    const grid = document.getElementById('productsGrid');
    const resultsCount = document.getElementById('resultsCount');
    const noResults = document.getElementById('noResults');
    const searchInput = document.getElementById('searchInput');
    const searchBtn = document.getElementById('searchBtn');
    const sortSelect = document.getElementById('sortSelect');
    const categoryButtons = Array.from(document.querySelectorAll('.filter-btn'));

let currentCategory = 'all';
let currentSearch = '';
let currentSort = 'name';
    let page = 1;
    let limit = 24;

    function fmt(price) {
        return new Intl.NumberFormat('ru-RU', { style: 'currency', currency: 'RUB', minimumFractionDigits: 0 }).format(price);
    }

    function render(list) {
        if (!list || !list.length) {
            grid.innerHTML = '';
            resultsCount.textContent = 'Найдено товаров: 0';
            noResults.style.display = '';
        return;
    }
    noResults.style.display = 'none';
        resultsCount.textContent = `Найдено товаров: ${list.length}`;
        grid.innerHTML = list.map(p => {
            const img = (p.images && p.images.length) ? (p.images[0].image_path || p.images[0]) : (p.image || 'images/product1.jpg');
            const brand = p.brand_name || p.brand || '';
            return `
            <div class="product-card" data-id="${p.id}">
            <div class="product-image">
                    <img src="${img}" alt="${p.name}" onerror="this.onerror=null;this.src='images/product1.jpg'">
            </div>
            <div class="product-info">
                    <h3>${p.name}</h3>
                    <p class="product-brand">${brand}</p>
                    <p class="product-price">${fmt(p.price)}</p>
                    <div class="product-actions" style="display:flex; gap:8px; justify-content:center;">
                        <button class="btn-details" data-product-id="${p.id}">Подробнее</button>
                        <button class="btn-add-to-cart" data-product-id="${p.id}" data-product-name="${p.name}" data-product-price="${p.price}">В корзину</button>
                    </div>
            </div>
        </div>
        `}).join('');
    }

    async function load() {
        const filters = { page, limit };
        if (currentCategory !== 'all') filters.category = currentCategory;
        if (currentSearch) filters.search = currentSearch;
        switch (currentSort) {
            case 'price-low': filters.sort = 'price_asc'; break;
            case 'price-high': filters.sort = 'price_desc'; break;
            case 'popular': filters.sort = 'popular'; break;
            default: filters.sort = 'name';
        }
        try {
            const res = await ProductsAPI.getProducts(filters);
            if (res.success) {
                render(res.data);
            } else {
                render([]);
            }
        } catch (e) {
            console.error(e);
            render([]);
        }
    }

    categoryButtons.forEach(btn => btn.addEventListener('click', () => {
        categoryButtons.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        currentCategory = btn.dataset.category;
        page = 1;
        load();
    }));

    sortSelect.addEventListener('change', () => {
        currentSort = sortSelect.value;
        load();
    });

    const doSearch = () => { currentSearch = (searchInput.value || '').trim(); page = 1; load(); };
    searchInput.addEventListener('input', doSearch);
    searchBtn.addEventListener('click', doSearch);

    document.addEventListener('click', async (e) => {
        const t = e.target;
        if (t.classList.contains('btn-details')) {
            const id = t.dataset.productId;
            if (id) window.location.href = `product.html?id=${id}`;
        }
    });

    document.addEventListener('DOMContentLoaded', load);
})();

