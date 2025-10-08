// API клиент для работы с PHP бэкендом

const API_BASE_URL = 'php/api';

// Базовый класс для API запросов
class ApiClient {
    static async request(endpoint, options = {}) {
        const url = `${API_BASE_URL}/${endpoint}`;
        const defaultOptions = {
            headers: {
                'Content-Type': 'application/json',
            },
        };

        const config = { ...defaultOptions, ...options };

        try {
            const response = await fetch(url, config);
            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || 'Ошибка сервера');
            }

            return data;
        } catch (error) {
            console.error('API Error:', error);
            throw error;
        }
    }

    static async get(endpoint, params = {}) {
        const queryString = new URLSearchParams(params).toString();
        const url = queryString ? `${endpoint}?${queryString}` : endpoint;
        
        return this.request(url, {
            method: 'GET',
        });
    }

    static async post(endpoint, data = {}) {
        return this.request(endpoint, {
            method: 'POST',
            body: JSON.stringify(data),
        });
    }

    static async postForm(endpoint, formData) {
        const url = `${API_BASE_URL}/${endpoint}`;
        try {
            const response = await fetch(url, {
                method: 'POST',
                body: formData
            });
            const data = await response.json();
            if (!response.ok) {
                throw new Error(data.message || 'Ошибка сервера');
            }
            return data;
        } catch (error) {
            console.error('API Error:', error);
            throw error;
        }
    }
}

// API для работы с товарами
class ProductsAPI {
    static async getProducts(filters = {}) {
        return ApiClient.get('products.php', { action: 'list', ...filters });
    }

    static async getProduct(id) {
        return ApiClient.get('products.php', { action: 'get', id });
    }

    static async findProductByName(name) {
        const res = await ApiClient.get('products.php', { action: 'list', search: name, limit: 1 });
        if (res && res.success && Array.isArray(res.data) && res.data.length) {
            return { success: true, data: res.data[0] };
        }
        return { success: false, data: null };
    }

    static async getCategories() {
        return ApiClient.get('products.php', { action: 'categories' });
    }

    static async getBrands() {
        return ApiClient.get('products.php', { action: 'brands' });
    }

    static async getRelatedProducts(id, categoryId, limit = 4) {
        return ApiClient.get('products.php', { 
            action: 'related', 
            id, 
            category_id: categoryId, 
            limit 
        });
    }
}

// API для работы с корзиной
class CartAPI {
    static async getCart() {
        return ApiClient.get('cart.php', { action: 'get' });
    }

    static async addToCart(productId, size = null, color = null, quantity = 1) {
        return ApiClient.post('cart.php?action=add', {
            product_id: productId,
            size,
            color,
            quantity
        });
    }

    static async updateCartItem(itemId, quantity) {
        return ApiClient.post('cart.php?action=update', {
            item_id: itemId,
            quantity
        });
    }

    static async removeFromCart(itemId) {
        return ApiClient.post('cart.php?action=remove', {
            item_id: itemId
        });
    }

    static async clearCart() {
        return ApiClient.post('cart.php?action=clear');
    }

    static async mergeCartOnLogin(userId) {
        return ApiClient.post('cart.php?action=merge', {
            user_id: userId
        });
    }

    static async checkout(shippingAddress = '', notes = '') {
        return ApiClient.post('cart.php?action=checkout', {
            shipping_address: shippingAddress,
            notes
        });
    }
}

// API для аутентификации
class AuthAPI {
    static async getCurrentUser() {
        return ApiClient.get('auth.php', { action: 'me' });
    }

    static async register(userData) {
        return ApiClient.post('auth.php?action=register', userData);
    }

    static async login(email, password) {
        return ApiClient.post('auth.php?action=login', {
            email,
            password
        });
    }

    static async logout() {
        return ApiClient.post('auth.php?action=logout');
    }

    static async updateProfile(userData) {
        return ApiClient.post('auth.php?action=update', userData);
    }

    static async changePassword(currentPassword, newPassword) {
        return ApiClient.post('auth.php?action=change-password', {
            current_password: currentPassword,
            new_password: newPassword
        });
    }
}

// Утилиты для работы с API
class ApiUtils {
    // Показ уведомлений
    static showNotification(message, type = 'success') {
        // Минималистичные всплывающие окна через alert там, где это необходимо
        try {
            alert(message);
        } catch (_) {
            console.log(String(message));
        }
    }

    // Обработка ошибок API
    static handleError(error) {
        console.error('API Error:', error);
        try {
            alert(error && error.message ? error.message : 'Произошла ошибка');
        } catch (_) {
            console.log('Произошла ошибка');
        }
    }

    // Форматирование цены
    static formatPrice(price) {
        return new Intl.NumberFormat('ru-RU', {
            style: 'currency',
            currency: 'RUB',
            minimumFractionDigits: 0
        }).format(price);
    }

    // Получение параметров URL
    static getUrlParams() {
        const params = new URLSearchParams(window.location.search);
        return Object.fromEntries(params.entries());
    }

    // Обновление URL без перезагрузки страницы
    static updateUrl(params) {
        const url = new URL(window.location);
        Object.keys(params).forEach(key => {
            if (params[key]) {
                url.searchParams.set(key, params[key]);
            } else {
                url.searchParams.delete(key);
            }
        });
        window.history.pushState({}, '', url);
    }
}

// Глобальные переменные для состояния приложения
window.AppState = {
    currentUser: null,
    cart: {
        items: [],
        total: 0,
        total_items: 0
    },
    filters: {
        category: '',
        brand: '',
        min_price: '',
        max_price: '',
        search: '',
        popular: '',
        sort: '',
        page: 1
    }
};

// Инициализация приложения
document.addEventListener('DOMContentLoaded', async function() {
    try {
        // Загружаем текущего пользователя
        await loadCurrentUser();
        
        // Загружаем корзину
        await loadCart();
        
        // Инициализируем обработчики событий
        initEventHandlers();
        
    } catch (error) {
        console.error('Ошибка инициализации:', error);
    }
});

// Загрузка текущего пользователя
async function loadCurrentUser() {
    try {
        const response = await AuthAPI.getCurrentUser();
        if (response.success) {
            window.AppState.currentUser = response.data;
            updateUserInterface();
        }
    } catch (error) {
        // Пользователь не авторизован - это нормально
        console.log('Пользователь не авторизован');
    }
}

// Загрузка корзины
async function loadCart() {
    try {
        const response = await CartAPI.getCart();
        if (response.success) {
            window.AppState.cart = response.data;
            updateCartInterface();
        }
    } catch (error) {
        console.error('Ошибка загрузки корзины:', error);
    }
}

// Обновление интерфейса пользователя
function updateUserInterface() {
    const user = window.AppState.currentUser;
    
    // Обновляем кнопки входа/выхода
    const loginButton = document.querySelector('.btn-login');
    if (loginButton) {
        if (user) {
            loginButton.innerHTML = `
                <i class="fas fa-user"></i>
                <span>Профиль</span>
            `;
            loginButton.setAttribute('href', 'profile.html');
            loginButton.onclick = null;
        } else {
            loginButton.innerHTML = `
                <i class="fas fa-user"></i>
                <span>Войти</span>
            `;
            loginButton.setAttribute('href', 'login.html');
            loginButton.onclick = null;
        }
    }

    // Если админ — ограничиваем навигацию только админ-панелью
    if (user && Number(user.id) === 1) {
        const navList = document.querySelector('.nav-list');
        if (navList) {
            navList.innerHTML = '<li><a href="admin.html" class="nav-link">Админ-панель</a></li>';
        }
        if (loginButton) {
            loginButton.innerHTML = `
                <i class="fas fa-user-shield"></i>
                <span>Админ-панель</span>
            `;
            loginButton.setAttribute('href', 'admin.html');
        }
    }
}

// Обновление интерфейса корзины
function updateCartInterface() {
    const cart = window.AppState.cart;
    
    // Обновляем счетчик товаров в корзине
    const cartCount = document.querySelector('.cart-count');
    if (cartCount) {
        cartCount.textContent = cart.total_items;
        cartCount.style.display = cart.total_items > 0 ? 'block' : 'none';
    }
    
    // Обновляем общую сумму
    const cartTotal = document.querySelector('.cart-total');
    if (cartTotal) {
        cartTotal.textContent = ApiUtils.formatPrice(cart.total);
    }
}

// Инициализация обработчиков событий
function initEventHandlers() {
    // Обработчик для кнопок "Добавить в корзину"
    document.addEventListener('click', async function(e) {
        const btn = e.target.closest && e.target.closest('.btn-add-to-cart');
        if (!btn) return;
        e.preventDefault();
        // Если это кнопка на странице товара (нет data-product-id и нет .product-card),
        // её обрабатывает локальный обработчик в product.js — выходим
        if (!btn.dataset.productId && !btn.closest('.product-card')) {
            return;
        }
        await handleAddToCart(btn);
        // Анимация кнопки без дубля добавления
        try {
            btn.textContent = 'Добавлено!';
            btn.style.background = '#27ae60';
            setTimeout(() => {
                btn.textContent = 'В корзину';
                btn.style.background = '';
            }, 2000);
        } catch (_) {}
    });
    
    // Обработчик для кнопок "Подробнее"
    document.addEventListener('click', function(e) {
        if (e.target.classList.contains('btn-details')) {
            e.preventDefault();
            const productId = e.target.dataset.productId;
            const productName = e.target.dataset.productName;
            if (productId) {
                window.location.href = `product.html?id=${productId}`;
                return;
            }
            if (productName) {
                // ищем по имени и перенаправляем по найденному id
                ProductsAPI.findProductByName(productName)
                    .then(res => {
                        if (res && res.success && res.data && res.data.id) {
                            window.location.href = `product.html?id=${res.data.id}`;
                        } else {
                            ApiUtils.showNotification('Товар не найден', 'error');
                        }
                    })
                    .catch(() => ApiUtils.showNotification('Ошибка поиска товара', 'error'));
            }
        }
    });
}

// Обработка добавления товара в корзину
async function handleAddToCart(button) {
    try {
        let productId = button.dataset.productId;
        let productName = button.dataset.productName;
        let productPrice = parseFloat(button.dataset.productPrice);
        // попытка взять данные из карточки, если не передали в data-*
        const card = button.closest('.product-card');
        if (!productId && card && card.dataset.id) {
            productId = card.dataset.id;
        }
        if (!productName && card) {
            const h3 = card.querySelector('h3');
            if (h3) productName = h3.textContent.trim();
        }
        if ((isNaN(productPrice) || !productPrice) && card) {
            const priceEl = card.querySelector('.product-price');
            if (priceEl) {
                const txt = priceEl.textContent.replace(/[^0-9]/g, '');
                if (txt) productPrice = parseFloat(txt);
            }
        }
        const size = button.dataset.size || null;
        const color = button.dataset.color || null;
        const quantity = parseInt(button.dataset.quantity) || 1;
        
        if (!productId && productName) {
            // найдём по имени
            try {
                const res = await ProductsAPI.findProductByName(productName);
                if (res && res.success && res.data && res.data.id) {
                    productId = res.data.id;
                }
            } catch (_) {}
        }

        if (!productId) {
            alert('Не удалось определить товар. Обновите страницу и попробуйте снова.');
            return;
        }
        
        if (!window.AppState.currentUser) {
            ApiUtils.showNotification('Войдите, чтобы добавить товар в корзину', 'error');
            setTimeout(() => { window.location.href = 'login.html'; }, 800);
            return;
        }
        await CartAPI.addToCart(productId, size, color, quantity);
        
        // Обновляем корзину
        await loadCart();
        
        ApiUtils.showNotification(`${productName} добавлен в корзину`);
        
    } catch (error) {
        ApiUtils.handleError(error);
    }
}

// Функция выхода
async function logout() {
    try {
        await AuthAPI.logout();
        window.AppState.currentUser = null;
        updateUserInterface();
        ApiUtils.showNotification('Вы успешно вышли из системы');
        
        // Перенаправляем на главную страницу
        setTimeout(() => {
            window.location.href = 'index.html';
        }, 1000);
        
    } catch (error) {
        ApiUtils.handleError(error);
    }
}

// Экспорт для использования в других модулях
window.ProductsAPI = ProductsAPI;
window.CartAPI = CartAPI;
window.AuthAPI = AuthAPI;
window.ApiUtils = ApiUtils;
