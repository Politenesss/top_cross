// Основной JavaScript файл для интернет-магазина ТопКросс

document.addEventListener('DOMContentLoaded', function() {
    // Инициализация всех функций
    initCartButtons();
    initSmoothScrolling();
    initMobileMenu();
    initScrollEffects();
});

// Функция для кнопок "В корзину"
function initCartButtons() {
    // Локальные обработчики отключены — используется глобальный в api.js
}

// Функция для кнопок "Подробнее" удалена - теперь используется onclick для прямого перехода

// Функция для плавной прокрутки
function initSmoothScrolling() {
    const links = document.querySelectorAll('a[href^="#"]');
    
    links.forEach(link => {
        link.addEventListener('click', function(e) {
            e.preventDefault();
            
            const targetId = this.getAttribute('href');
            const targetElement = document.querySelector(targetId);
            
            if (targetElement) {
                targetElement.scrollIntoView({
                    behavior: 'smooth',
                    block: 'start'
                });
            }
        });
    });
}

// Функция для мобильного меню
function initMobileMenu() {
    const nav = document.querySelector('.nav');
    const navList = document.querySelector('.nav-list');
    
    // Создаем кнопку мобильного меню
    const mobileMenuBtn = document.createElement('button');
    mobileMenuBtn.className = 'mobile-menu-btn';
    mobileMenuBtn.innerHTML = '<i class="fas fa-bars"></i>';
    
    // Добавляем кнопку в навигацию
    nav.appendChild(mobileMenuBtn);
    
    // Обработчик для мобильного меню
    mobileMenuBtn.addEventListener('click', function() {
        navList.classList.toggle('active');
        this.classList.toggle('active');
    });
    
    // Закрываем меню при клике на ссылку
    const navLinks = document.querySelectorAll('.nav-link');
    navLinks.forEach(link => {
        link.addEventListener('click', () => {
            navList.classList.remove('active');
            mobileMenuBtn.classList.remove('active');
        });
    });
}

// Функция для эффектов при прокрутке
function initScrollEffects() {
    const observerOptions = {
        threshold: 0.1,
        rootMargin: '0px 0px -50px 0px'
    };
    
    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add('animate-in');
            }
        });
    }, observerOptions);
    
    // Наблюдаем за элементами для анимации
    const animateElements = document.querySelectorAll('.category-card, .product-card, .feature-item');
    animateElements.forEach(el => observer.observe(el));
}

// Функция добавления в корзину
function addToCart(productName, productPrice) {
    // Получаем текущую корзину из localStorage
    let cart = JSON.parse(localStorage.getItem('cart')) || [];
    
    // Добавляем товар в корзину
    const product = {
        name: productName,
        price: productPrice,
        quantity: 1,
        id: Date.now() // Простой ID для демонстрации
    };
    
    // Проверяем, есть ли уже такой товар в корзине
    const existingProductIndex = cart.findIndex(item => item.name === productName);
    
    if (existingProductIndex !== -1) {
        cart[existingProductIndex].quantity += 1;
    } else {
        cart.push(product);
    }
    
    // Сохраняем обновленную корзину
    localStorage.setItem('cart', JSON.stringify(cart));
    
    // Обновляем счетчик корзины (если есть)
    updateCartCounter();
}

// Функция добавления в корзину с главной страницы
function addToCartFromMain(productName, productPrice) {
    addToCart(productName, productPrice);
}

// Функция обновления счетчика корзины
function updateCartCounter() {
    const cart = JSON.parse(localStorage.getItem('cart')) || [];
    const totalItems = cart.reduce((total, item) => total + item.quantity, 0);
    
    // Если есть элемент счетчика корзины, обновляем его
    const cartCounter = document.querySelector('.cart-counter');
    if (cartCounter) {
        cartCounter.textContent = totalItems;
        cartCounter.style.display = totalItems > 0 ? 'block' : 'none';
    }
}

// Функция показа уведомлений
function showNotification(message, type = 'info') { /* отключено по требованию */ }

// Функция модального окна быстрого просмотра удалена - больше не используется

// Добавляем CSS для мобильного меню
const mobileMenuCSS = `
    @media (max-width: 768px) {
        .mobile-menu-btn {
            display: block;
            background: none;
            border: none;
            color: white;
            font-size: 1.5rem;
            cursor: pointer;
            padding: 10px;
        }
        
        .nav-list {
            position: absolute;
            top: 100%;
            left: 0;
            right: 0;
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            flex-direction: column;
            padding: 20px;
            transform: translateY(-100%);
            opacity: 0;
            visibility: hidden;
            transition: all 0.3s ease;
        }
        
        .nav-list.active {
            transform: translateY(0);
            opacity: 1;
            visibility: visible;
        }
        
        .nav {
            position: relative;
        }
    }
    
    @media (min-width: 769px) {
        .mobile-menu-btn {
            display: none;
        }
    }
    
    .animate-in {
        animation: fadeInUp 0.6s ease forwards;
    }
    
    @keyframes fadeInUp {
        from {
            opacity: 0;
            transform: translateY(30px);
        }
        to {
            opacity: 1;
            transform: translateY(0);
        }
    }
`;

// Добавляем стили в head
const style = document.createElement('style');
style.textContent = mobileMenuCSS;
document.head.appendChild(style); 
