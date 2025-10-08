# Установка и настройка интернет-магазина ТопКросс

## Требования

- PHP 7.4 или выше
- MySQL 5.7 или выше
- Веб-сервер (Apache/Nginx)
- Браузер с поддержкой ES6+

## Установка

### 1. Настройка базы данных

1. Создайте базу данных MySQL:
```sql
CREATE DATABASE topcross_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

2. Импортируйте схему базы данных:
```bash
mysql -u root -p topcross_db < database/schema.sql
```

### 2. Настройка PHP

1. Откройте файл `php/config/database.php`
2. Обновите параметры подключения к базе данных:
```php
private $host = 'localhost';        // Хост базы данных
private $db_name = 'topcross_db';   // Имя базы данных
private $username = 'root';         // Имя пользователя
private $password = '';             // Пароль
```

### 3. Настройка веб-сервера

#### Apache
1. Убедитесь, что модуль `mod_rewrite` включен
2. Создайте файл `.htaccess` в корне проекта:
```apache
RewriteEngine On
RewriteCond %{REQUEST_FILENAME} !-f
RewriteCond %{REQUEST_FILENAME} !-d
RewriteRule ^api/(.*)$ php/api/$1.php [QSA,L]
```

#### Nginx
Добавьте в конфигурацию:
```nginx
location /api/ {
    try_files $uri $uri/ /php/api/$1.php?$query_string;
}
```

### 4. Настройка прав доступа

Убедитесь, что у веб-сервера есть права на чтение всех файлов:
```bash
chmod -R 755 /path/to/project
chmod -R 777 php/api/  # Для записи логов (если нужно)
```

## Структура проекта

```
cursach2.0/
├── css/                    # Стили
├── js/                     # JavaScript
│   ├── api.js             # API клиент
│   ├── main.js            # Основная логика
│   ├── catalog.js         # Каталог товаров
│   └── product.js         # Страница товара
├── php/                   # PHP бэкенд
│   ├── config/
│   │   └── database.php   # Конфигурация БД
│   └── api/
│       ├── products.php   # API товаров
│       ├── cart.php       # API корзины
│       └── auth.php       # API аутентификации
├── database/
│   └── schema.sql         # Схема базы данных
├── images/                # Изображения
├── index.html             # Главная страница
├── catalog.html           # Каталог
├── product.html           # Страница товара
├── about.html             # О нас
└── login.html             # Авторизация
```

## API Endpoints

### Товары
- `GET /api/products.php?action=list` - Список товаров
- `GET /api/products.php?action=get&id=1` - Получить товар
- `GET /api/products.php?action=categories` - Категории
- `GET /api/products.php?action=brands` - Бренды
- `GET /api/products.php?action=related&id=1&category_id=1` - Похожие товары

### Корзина
- `GET /api/cart.php?action=get` - Получить корзину
- `POST /api/cart.php?action=add` - Добавить в корзину
- `POST /api/cart.php?action=update` - Обновить корзину
- `POST /api/cart.php?action=remove` - Удалить из корзины
- `POST /api/cart.php?action=clear` - Очистить корзину

### Аутентификация
- `GET /api/auth.php?action=me` - Текущий пользователь
- `POST /api/auth.php?action=register` - Регистрация
- `POST /api/auth.php?action=login` - Вход
- `POST /api/auth.php?action=logout` - Выход
- `POST /api/auth.php?action=update` - Обновить профиль

## Использование

### 1. Запуск локального сервера

```bash
# PHP встроенный сервер
php -S localhost:8000

# Или используйте XAMPP/WAMP/MAMP
```

### 2. Открытие в браузере

Перейдите по адресу: `http://localhost:8000`

### 3. Тестирование API

```javascript
// Получить все товары
const products = await ProductsAPI.getProducts();

// Получить товары с фильтрами
const filteredProducts = await ProductsAPI.getProducts({
    category: 'sport',
    min_price: 10000,
    max_price: 20000,
    search: 'nike'
});

// Добавить товар в корзину
await CartAPI.addToCart(1, 42, 'Белый', 1);

// Авторизация
await AuthAPI.login('user@example.com', 'password');
```

## Возможные проблемы

### 1. Ошибки подключения к БД
- Проверьте параметры в `php/config/database.php`
- Убедитесь, что MySQL запущен
- Проверьте права пользователя БД

### 2. CORS ошибки
- Убедитесь, что заголовки CORS настроены в PHP файлах
- Проверьте настройки веб-сервера

### 3. Ошибки 404 для API
- Проверьте настройки URL rewriting
- Убедитесь, что файлы находятся в правильных папках

### 4. Проблемы с сессиями
- Убедитесь, что PHP сессии включены
- Проверьте права на папку сессий

## Дополнительные настройки

### 1. Безопасность
- Измените пароли по умолчанию
- Настройте HTTPS
- Ограничьте доступ к папке `php/`

### 2. Производительность
- Включите кеширование
- Оптимизируйте изображения
- Настройте сжатие

### 3. Мониторинг
- Настройте логирование ошибок
- Добавьте метрики производительности
- Настройте резервное копирование БД
