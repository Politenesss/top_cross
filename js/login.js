// JavaScript для страницы входа

document.addEventListener('DOMContentLoaded', function() {
    initTabs();
    initPasswordToggles();
    initFormValidation();
    initPhoneMask();
});

// Инициализация табов
function initTabs() {
    const tabButtons = document.querySelectorAll('.tab-btn');
    const tabContents = document.querySelectorAll('.tab-content');
    
    tabButtons.forEach(button => {
        button.addEventListener('click', function() {
            const targetTab = this.getAttribute('data-tab');
            
            // Убираем активный класс со всех кнопок и контента
            tabButtons.forEach(btn => btn.classList.remove('active'));
            tabContents.forEach(content => content.classList.remove('active'));
            
            // Добавляем активный класс к выбранной кнопке и контенту
            this.classList.add('active');
            document.getElementById(targetTab).classList.add('active');
        });
    });
}

// Инициализация переключения видимости пароля
function initPasswordToggles() {
    const passwordToggles = document.querySelectorAll('.password-toggle');
    
    passwordToggles.forEach(toggle => {
        toggle.addEventListener('click', function() {
            const input = this.previousElementSibling;
            const icon = this.querySelector('i');
            
            if (input.type === 'password') {
                input.type = 'text';
                icon.classList.remove('fa-eye');
                icon.classList.add('fa-eye-slash');
            } else {
                input.type = 'password';
                icon.classList.remove('fa-eye-slash');
                icon.classList.add('fa-eye');
            }
        });
    });
}

// Инициализация валидации форм
function initFormValidation() {
    const loginForm = document.getElementById('loginForm');
    const registerForm = document.getElementById('registerForm');
    
    if (loginForm) {
        loginForm.addEventListener('submit', handleLoginSubmit);
    }
    
    if (registerForm) {
        registerForm.addEventListener('submit', handleRegisterSubmit);
    }
}

// Обработка отправки формы входа
function handleLoginSubmit(e) {
    e.preventDefault();
    
    const formData = new FormData(e.target);
    const email = formData.get('email');
    const password = formData.get('password');
    const remember = formData.get('remember');
    
    // Простая валидация
    if (!validateEmail(email)) {
        showFormError('Введите корректный email адрес');
        return;
    }
    
    if (password.length < 6) {
        showFormError('Пароль должен содержать минимум 6 символов');
        return;
    }
    
    // Имитация отправки на сервер
    showFormSuccess('Вход выполнен успешно!');
    
    // Сохраняем данные в localStorage если выбрано "запомнить меня"
    if (remember) {
        localStorage.setItem('userEmail', email);
    }
    
    // Перенаправляем на главную страницу через 2 секунды
    setTimeout(() => {
        window.location.href = 'index.html';
    }, 2000);
}

// Обработка отправки формы регистрации
function handleRegisterSubmit(e) {
    e.preventDefault();
    
    const formData = new FormData(e.target);
    const name = formData.get('name');
    const email = formData.get('email');
    const phone = formData.get('phone');
    const password = formData.get('password');
    const passwordConfirm = formData.get('password_confirm');
    const agree = formData.get('agree');
    
    // Валидация
    if (name.length < 2) {
        showFormError('Имя должно содержать минимум 2 символа');
        return;
    }
    
    if (!validateEmail(email)) {
        showFormError('Введите корректный email адрес');
        return;
    }
    
    if (!validatePhone(phone)) {
        showFormError('Введите корректный номер телефона');
        return;
    }
    
    if (password.length < 6) {
        showFormError('Пароль должен содержать минимум 6 символов');
        return;
    }
    
    if (password !== passwordConfirm) {
        showFormError('Пароли не совпадают');
        return;
    }
    
    if (!agree) {
        showFormError('Необходимо согласиться с условиями использования');
        return;
    }
    
    // Имитация отправки на сервер
    showFormSuccess('Регистрация выполнена успешно!');
    
    // Сохраняем данные пользователя
    const userData = {
        name: name,
        email: email,
        phone: phone,
        registeredAt: new Date().toISOString()
    };
    
    localStorage.setItem('userData', JSON.stringify(userData));
    
    // Перенаправляем на главную страницу через 2 секунды
    setTimeout(() => {
        window.location.href = 'index.html';
    }, 2000);
}

// Валидация email
function validateEmail(email) {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
}

// Валидация телефона
function validatePhone(phone) {
    const phoneRegex = /^[\+]?[0-9\s\-\(\)]{10,}$/;
    return phoneRegex.test(phone);
}

// Показ ошибки формы
function showFormError(message) {
    const notification = createNotification(message, 'error');
    document.body.appendChild(notification);
    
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

// Показ успешного сообщения
function showFormSuccess(message) {
    const notification = createNotification(message, 'success');
    document.body.appendChild(notification);
    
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

// Создание уведомления
function createNotification(message, type) {
    const notification = document.createElement('div');
    notification.className = `form-notification form-notification-${type}`;
    notification.innerHTML = `
        <div class="notification-content">
            <span class="notification-message">${message}</span>
            <button class="notification-close">&times;</button>
        </div>
    `;
    
    notification.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        background: ${type === 'success' ? '#27ae60' : '#e74c3c'};
        color: white;
        padding: 15px 20px;
        border-radius: 5px;
        box-shadow: 0 4px 12px rgba(0,0,0,0.15);
        z-index: 10000;
        transform: translateX(100%);
        transition: transform 0.3s ease;
        max-width: 300px;
    `;
    
    // Показываем уведомление
    setTimeout(() => {
        notification.style.transform = 'translateX(0)';
    }, 100);
    
    // Обработчик закрытия
    const closeBtn = notification.querySelector('.notification-close');
    closeBtn.addEventListener('click', () => {
        notification.style.transform = 'translateX(100%)';
        setTimeout(() => {
            if (document.body.contains(notification)) {
                document.body.removeChild(notification);
            }
        }, 300);
    });
    
    return notification;
}

// Инициализация маски для телефона
function initPhoneMask() {
    const phoneInput = document.getElementById('registerPhone');
    
    if (phoneInput) {
        phoneInput.addEventListener('input', function(e) {
            let value = e.target.value.replace(/\D/g, '');
            
            if (value.length > 0) {
                if (value.length <= 3) {
                    value = `+7 (${value}`;
                } else if (value.length <= 6) {
                    value = `+7 (${value.slice(0, 3)}) ${value.slice(3)}`;
                } else if (value.length <= 8) {
                    value = `+7 (${value.slice(0, 3)}) ${value.slice(3, 6)}-${value.slice(6)}`;
                } else {
                    value = `+7 (${value.slice(0, 3)}) ${value.slice(3, 6)}-${value.slice(6, 8)}-${value.slice(8, 10)}`;
                }
            }
            
            e.target.value = value;
        });
    }
}

// Загрузка сохраненного email при загрузке страницы
document.addEventListener('DOMContentLoaded', function() {
    const savedEmail = localStorage.getItem('userEmail');
    if (savedEmail) {
        const emailInput = document.getElementById('loginEmail');
        if (emailInput) {
            emailInput.value = savedEmail;
        }
    }
}); 