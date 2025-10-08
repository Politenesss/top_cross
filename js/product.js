// JavaScript для страницы товара

// В проде грузим товар из API, локальные данные больше не используем

// Глобальные переменные
let currentProduct = null;
let selectedSize = null;
let selectedQuantity = 1;

function imgPathFromApi(product) {
    if (product && product.images && product.images.length) {
        const first = product.images[0];
        return first.image_path || first;
    }
    return product && product.image ? product.image : 'images/product1.jpg';
}

// Инициализация при загрузке страницы
document.addEventListener('DOMContentLoaded', function() {
    initProductPage();
});

// Инициализация страницы товара
async function initProductPage() {
    const urlParams = new URLSearchParams(window.location.search);
    const productId = urlParams.get('id');
    if (!productId) { showError('Товар не найден'); return; }

    try {
        const res = await ProductsAPI.getProduct(productId);
        if (!res || !res.success || !res.data) { showError('Товар не найден'); return; }
        currentProduct = normalizeProduct(res.data);
        loadProductData();
        initQuantityControls();
        initSizeSelector();
        initActionButtons();
        initThumbnails();
        loadRelatedProducts();
    } catch (e) {
        console.error(e);
        showError('Ошибка загрузки товара');
    }
}

function normalizeProduct(p) {
    return {
        id: p.id,
        name: p.name,
        price: Number(p.price || 0),
        description: p.description || '',
        category: p.category || p.category_slug || 'other',
        brand: p.brand_name || p.brand || '',
        image: imgPathFromApi(p),
        images: (p.images || []).map(i => i.image_path || i),
        material: p.material || '',
        weight: p.weight || '',
        season: p.season || '',
        colors: (p.colors || []).map(c => c.color_name || c.name || c),
        sizes: (p.sizes || []).map(s => s.size || s)
    };
}

// Загрузка данных товара
function loadProductData() {
    // Обновляем заголовок страницы
    document.title = `${currentProduct.name} - ТопКросс`;
    
    // Обновляем хлебные крошки
    updateBreadcrumbs();
    
    // Основная информация
    document.getElementById('productName').textContent = currentProduct.name;
    document.getElementById('productPrice').textContent = `${currentProduct.price.toLocaleString()} ₽`;
    document.getElementById('productDescription').textContent = currentProduct.description;
    
    // Главное изображение
    const mainImage = document.getElementById('mainProductImage');
    mainImage.src = currentProduct.image;
    mainImage.alt = currentProduct.name;
    
    // Характеристики
    loadProductDetails();
    
    // Размеры
    loadSizeOptions();
    // Проставляем data-* для глобального обработчика на всякий случай
    const addToCartBtnInit = document.getElementById('addToCartBtn');
    if (addToCartBtnInit) {
        addToCartBtnInit.dataset.productId = String(currentProduct.id);
        addToCartBtnInit.dataset.productName = currentProduct.name;
        addToCartBtnInit.dataset.productPrice = String(currentProduct.price);
    }
    
    // Миниатюры
    loadThumbnails();
}

// Обновление хлебных крошек
function updateBreadcrumbs() {
    const categoryNames = {
        'sport': 'Спортивные',
        'casual': 'Повседневные',
        'fashion': 'Модные',
        'outdoor': 'Туристические'
    };
    
    document.getElementById('breadcrumb-category').textContent = categoryNames[currentProduct.category];
    document.getElementById('breadcrumb-product').textContent = currentProduct.name;
}

// Загрузка характеристик
function loadProductDetails() {
    const detailsContainer = document.getElementById('productDetails');
    
    const details = [
        { label: 'Бренд', value: currentProduct.brand },
        { label: 'Материал', value: currentProduct.material },
        { label: 'Вес', value: currentProduct.weight },
        { label: 'Сезон', value: currentProduct.season },
        { label: 'Цвета', value: currentProduct.colors.join(', ') }
    ];
    
    detailsContainer.innerHTML = details.map(detail => `
        <div class="detail-item">
            <span class="detail-label">${detail.label}:</span>
            <span class="detail-value">${detail.value}</span>
        </div>
    `).join('');
}

// Загрузка размеров
function loadSizeOptions() {
    const sizeContainer = document.getElementById('sizeOptions');
    
    sizeContainer.innerHTML = currentProduct.sizes.map(size => `
        <div class="size-option" data-size="${size}">${size}</div>
    `).join('');
    
    // Выбираем первый доступный размер
    const firstSize = sizeContainer.querySelector('.size-option');
    if (firstSize) {
        firstSize.classList.add('selected');
        selectedSize = firstSize.getAttribute('data-size');
    }
}

// Загрузка миниатюр
function loadThumbnails() {
    const thumbnailsContainer = document.getElementById('thumbnailImages');
    
    // Используем массив изображений из данных товара
    const thumbnails = (currentProduct.images && currentProduct.images.length)
        ? currentProduct.images
        : [currentProduct.image];
    
    thumbnailsContainer.innerHTML = thumbnails.map((thumb, index) => `
        <div class="thumbnail ${index === 0 ? 'active' : ''}" data-image="${thumb}">
            <img src="${thumb}" alt="${currentProduct.name} ${index + 1}">
        </div>
    `).join('');
}

// Инициализация управления количеством
function initQuantityControls() {
    const decreaseBtn = document.getElementById('decreaseQty');
    const increaseBtn = document.getElementById('increaseQty');
    const quantityInput = document.getElementById('quantity');
    
    decreaseBtn.addEventListener('click', () => {
        if (selectedQuantity > 1) {
            selectedQuantity--;
            quantityInput.value = selectedQuantity;
        }
    });
    
    increaseBtn.addEventListener('click', () => {
        if (selectedQuantity < 10) {
            selectedQuantity++;
            quantityInput.value = selectedQuantity;
        }
    });
    
    quantityInput.addEventListener('change', (e) => {
        const value = parseInt(e.target.value);
        if (value >= 1 && value <= 10) {
            selectedQuantity = value;
        } else {
            e.target.value = selectedQuantity;
        }
    });
}

// Инициализация выбора размера
function initSizeSelector() {
    const sizeOptions = document.querySelectorAll('.size-option');
    
    sizeOptions.forEach(option => {
        option.addEventListener('click', function() {
            if (this.classList.contains('unavailable')) return;
            
            // Убираем выделение с других размеров
            sizeOptions.forEach(opt => opt.classList.remove('selected'));
            
            // Выделяем выбранный размер
            this.classList.add('selected');
            selectedSize = this.getAttribute('data-size');
            const btn = document.getElementById('addToCartBtn');
            if (btn) btn.dataset.size = String(selectedSize);
        });
    });
}

// Инициализация кнопок действий
function initActionButtons() {
    const addToCartBtn = document.getElementById('addToCartBtn');
    const hasSizes = Array.isArray(currentProduct.sizes) && currentProduct.sizes.length > 0;
    
    addToCartBtn.addEventListener('click', () => {
        if (hasSizes && !selectedSize) {
            showNotification('Выберите размер', 'warning');
            return;
        }
        addToCart();
    });
    
    // Кнопка «Купить сейчас» удалена
}

// Инициализация миниатюр
function initThumbnails() {
    const thumbnails = document.querySelectorAll('.thumbnail');
    
    thumbnails.forEach(thumbnail => {
        thumbnail.addEventListener('click', function() {
            // Убираем активный класс с других миниатюр
            thumbnails.forEach(thumb => thumb.classList.remove('active'));
            
            // Добавляем активный класс к выбранной миниатюре
            this.classList.add('active');
            
            // Обновляем главное изображение
            const imageSrc = this.getAttribute('data-image');
            const mainImage = document.getElementById('mainProductImage');
            mainImage.src = imageSrc;
        });
    });
}

// Добавление в корзину
async function addToCart() {
    try {
        if (!window.AppState || !window.AppState.currentUser) {
            try { showNotification('Войдите, чтобы оформить заказ', 'warning'); } catch (_) { /* noop */ }
            setTimeout(() => { window.location.href = 'login.html'; }, 800);
            return false;
        }
        await CartAPI.addToCart(currentProduct.id, selectedSize, null, selectedQuantity);
        // Обновим глобальную корзину
        try { const cart = await CartAPI.getCart(); if (cart && cart.success) { window.AppState.cart = cart.data; updateCartCounter(); } } catch (_) {}
        // Анимация кнопки
        const addToCartBtn = document.getElementById('addToCartBtn');
        const originalText = addToCartBtn.innerHTML;
        addToCartBtn.innerHTML = '<i class="fas fa-check"></i><span>Добавлено!</span>';
        addToCartBtn.style.background = '#27ae60';
        setTimeout(() => {
            addToCartBtn.innerHTML = originalText;
            addToCartBtn.style.background = '';
        }, 2000);
        return true;
    } catch (e) {
        alert(e && e.message ? e.message : 'Ошибка добавления в корзину');
        return false;
    }
}

// Загрузка похожих товаров
function loadRelatedProducts() {
    const relatedContainer = document.getElementById('relatedProducts');
    
    // Находим товары из той же категории, исключая текущий
    // Вытягиваем связанные товары из API по категории
    const relatedProducts = window.ProductsAPI && ProductsAPI.getProducts
        ? []
        : [];
    
    if (relatedProducts.length === 0) {
        relatedContainer.parentElement.style.display = 'none';
        return;
    }
    
    relatedContainer.innerHTML = '';
}

// Функция показа уведомлений
function showNotification(message, type = 'info') {
    const notification = document.createElement('div');
    notification.className = `notification notification-${type}`;
    notification.innerHTML = `
        <div class="notification-content">
            <span class="notification-message">${message}</span>
            <button class="notification-close">&times;</button>
        </div>
    `;
    
    const colors = {
        'success': '#27ae60',
        'warning': '#f39c12',
        'error': '#e74c3c',
        'info': '#3498db'
    };
    
    notification.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        background: ${colors[type] || colors.info};
        color: white;
        padding: 15px 20px;
        border-radius: 5px;
        box-shadow: 0 4px 12px rgba(0,0,0,0.15);
        z-index: 10000;
        transform: translateX(100%);
        transition: transform 0.3s ease;
        max-width: 300px;
    `;
    
    document.body.appendChild(notification);
    
    setTimeout(() => {
        notification.style.transform = 'translateX(0)';
    }, 100);
    
    const closeBtn = notification.querySelector('.notification-close');
    closeBtn.addEventListener('click', () => {
        notification.style.transform = 'translateX(100%)';
        setTimeout(() => {
            if (document.body.contains(notification)) {
                document.body.removeChild(notification);
            }
        }, 300);
    });
    
    setTimeout(() => {
        if (document.body.contains(notification)) {
            notification.style.transform = 'translateX(100%)';
            setTimeout(() => {
                if (document.body.contains(notification)) {
                    document.body.removeChild(notification);
                }
            }, 300);
        }
    }, 3000);
}

// Функция обновления счетчика корзины
function updateCartCounter() {
    const cart = JSON.parse(localStorage.getItem('cart')) || [];
    const totalItems = cart.reduce((total, item) => total + item.quantity, 0);
    
    const cartCounter = document.querySelector('.cart-counter');
    if (cartCounter) {
        cartCounter.textContent = totalItems;
        cartCounter.style.display = totalItems > 0 ? 'block' : 'none';
    }
}

// Функция показа ошибки
function showError(message) {
    document.body.innerHTML = `
        <div style="
            display: flex;
            align-items: center;
            justify-content: center;
            min-height: 100vh;
            background: #f8f9fa;
            font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
        ">
            <div style="
                text-align: center;
                background: white;
                padding: 40px;
                border-radius: 15px;
                box-shadow: 0 10px 30px rgba(0,0,0,0.1);
                max-width: 400px;
            ">
                <i class="fas fa-exclamation-triangle" style="
                    font-size: 3rem;
                    color: #e74c3c;
                    margin-bottom: 20px;
                "></i>
                <h2 style="color: #333; margin-bottom: 15px;">Ошибка</h2>
                <p style="color: #666; margin-bottom: 30px;">${message}</p>
                <a href="catalog.html" style="
                    display: inline-block;
                    background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
                    color: white;
                    padding: 12px 25px;
                    text-decoration: none;
                    border-radius: 25px;
                    font-weight: 500;
                    transition: all 0.3s ease;
                ">Вернуться в каталог</a>
            </div>
        </div>
    `;
}
