-- Создание базы данных для интернет-магазина кроссовок
CREATE DATABASE IF NOT EXISTS topcross_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE topcross_db;

-- Таблица категорий
CREATE TABLE categories (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    slug VARCHAR(100) NOT NULL UNIQUE,
    description TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Таблица брендов
CREATE TABLE brands (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    logo VARCHAR(255),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Таблица товаров
CREATE TABLE products (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    description TEXT,
    price DECIMAL(10,2) NOT NULL,
    category_id INT,
    brand_id INT,
    image VARCHAR(255),
    popular BOOLEAN DEFAULT FALSE,
    in_stock BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE SET NULL,
    FOREIGN KEY (brand_id) REFERENCES brands(id) ON DELETE SET NULL
);

-- Таблица изображений товаров
CREATE TABLE product_images (
    id INT AUTO_INCREMENT PRIMARY KEY,
    product_id INT NOT NULL,
    image_path VARCHAR(255) NOT NULL,
    is_primary BOOLEAN DEFAULT FALSE,
    sort_order INT DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
);

-- Таблица размеров товаров
CREATE TABLE product_sizes (
    id INT AUTO_INCREMENT PRIMARY KEY,
    product_id INT NOT NULL,
    size INT NOT NULL,
    quantity INT DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE,
    UNIQUE KEY unique_product_size (product_id, size)
);

-- Таблица цветов товаров
CREATE TABLE product_colors (
    id INT AUTO_INCREMENT PRIMARY KEY,
    product_id INT NOT NULL,
    color_name VARCHAR(100) NOT NULL,
    color_code VARCHAR(7),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
);

-- Таблица пользователей
CREATE TABLE users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    email VARCHAR(255) NOT NULL UNIQUE,
    password VARCHAR(255) NOT NULL,
    first_name VARCHAR(100),
    last_name VARCHAR(100),
    phone VARCHAR(20),
    address TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- Таблица корзины
CREATE TABLE cart (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT,
    session_id VARCHAR(255),
    product_id INT NOT NULL,
    size INT,
    color VARCHAR(100),
    quantity INT DEFAULT 1,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
);

-- Таблица заказов
CREATE TABLE orders (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT,
    order_number VARCHAR(50) NOT NULL UNIQUE,
    total_amount DECIMAL(10,2) NOT NULL,
    status ENUM('pending', 'processing', 'shipped', 'delivered', 'cancelled') DEFAULT 'pending',
    payment_status ENUM('pending', 'paid', 'failed', 'refunded') DEFAULT 'pending',
    shipping_address TEXT,
    notes TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
);

-- Таблица позиций заказа
CREATE TABLE order_items (
    id INT AUTO_INCREMENT PRIMARY KEY,
    order_id INT NOT NULL,
    product_id INT NOT NULL,
    product_name VARCHAR(255) NOT NULL,
    product_price DECIMAL(10,2) NOT NULL,
    size INT,
    color VARCHAR(100),
    quantity INT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
    FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
);

-- Вставка начальных данных
INSERT INTO categories (name, slug, description) VALUES
('Спортивные', 'sport', 'Кроссовки для спорта и тренировок'),
('Повседневные', 'casual', 'Кроссовки для повседневной носки'),
('Модные', 'fashion', 'Стильные кроссовки для модных образов'),
('Туристические', 'outdoor', 'Кроссовки для активного отдыха и туризма');

INSERT INTO brands (name, logo) VALUES
('Nike', 'images/brands/nike.png'),
('Adidas', 'images/brands/adidas.png'),
('Puma', 'images/brands/puma.png'),
('Salomon', 'images/brands/salomon.png'),
('Asics', 'images/brands/asics.png'),
('Converse', 'images/brands/converse.png'),
('Vans', 'images/brands/vans.png'),
('Merrell', 'images/brands/merrell.png'),
('Under Armour', 'images/brands/under-armour.png');

-- Вставка товаров
INSERT INTO products (name, description, price, category_id, brand_id, image, popular) VALUES
('Nike Air Max 270', 'Спортивные кроссовки Nike Air Max 270 с максимальной амортизацией для комфортного бега и повседневной носки. Инновационная технология Air Max обеспечивает отличную поддержку стопы и долговечность.', 12990.00, 1, 1, 'images/Nike Air Max 270.webp', TRUE),
('Adidas Ultraboost 22', 'Профессиональные кроссовки Adidas Ultraboost 22 с технологией Boost для максимальной энергоотдачи. Идеальны для длительных пробежек и интенсивных тренировок.', 15990.00, 1, 2, 'images/Adidas Ultraboost 22.webp', TRUE),
('Puma RS-X 3', 'Модные кроссовки Puma RS-X 3 в ретро стиле с современными технологиями. Уникальный дизайн и комфорт для городских прогулок.', 9990.00, 3, 3, 'images/Puma RS-X 3.webp', FALSE),
('Nike Air Jordan 1', 'Легендарные кроссовки Nike Air Jordan 1 - символ баскетбольной культуры. Классический дизайн и премиальное качество.', 18990.00, 3, 1, 'images/Nike Air Jordan 1.jpg', TRUE),
('Adidas Stan Smith', 'Классические кроссовки Adidas Stan Smith для повседневной носки. Временной дизайн и универсальность для любого стиля.', 8990.00, 2, 2, 'images/Adidas Stan Smith.webp', FALSE),
('Salomon Speedcross 5', 'Туристические кроссовки Salomon Speedcross 5 для активного отдыха и трейлраннинга. Отличное сцепление и защита от влаги.', 14990.00, 4, 4, 'images/Salomon Speedcross 5.webp', FALSE),
('Asics Gel-Kayano 28', 'Профессиональные кроссовки Asics Gel-Kayano 28 для бега с максимальной поддержкой и амортизацией. Технология Gel для комфорта.', 16990.00, 1, 5, 'images/Asics Gel-Kayano 28.webp', TRUE),
('Converse Chuck Taylor', 'Классические кеды Converse Chuck Taylor для повседневной носки. Временной дизайн и универсальность.', 6990.00, 2, 6, 'images/Converse Chuck Taylor.jpeg', FALSE),
('Vans Old Skool', 'Стильные кроссовки Vans Old Skool для молодежи. Классический дизайн скейтбординга с современным комфортом.', 7990.00, 3, 7, 'images/Vans Old Skool.jpg', FALSE),
('Merrell Moab 2', 'Туристические ботинки Merrell Moab 2 для походов и активного отдыха. Отличная защита и комфорт на любой местности.', 12990.00, 4, 8, 'images/Merrell Moab 2.webp', FALSE),
('Under Armour HOVR', 'Спортивные кроссовки Under Armour HOVR для тренировок с технологией энергоотдачи. Идеальны для бега и фитнеса.', 13990.00, 1, 9, 'images/Under Armour HOVR.webp', FALSE);

-- Вставка изображений товаров
INSERT INTO product_images (product_id, image_path, is_primary, sort_order) VALUES
(1, 'images/Nike Air Max 270.webp', TRUE, 1),
(1, 'images/Nike Air Max 270_2.webp', FALSE, 2),
(1, 'images/Nike Air Max 270_3.webp', FALSE, 3),
(1, 'images/Nike Air Max 270_4.webp', FALSE, 4),
(2, 'images/Adidas Ultraboost 22.webp', TRUE, 1),
(2, 'images/Adidas Ultraboost 22_2.webp', FALSE, 2),
(2, 'images/Adidas Ultraboost 22_3.webp', FALSE, 3),
(2, 'images/Adidas Ultraboost 22_4.webp', FALSE, 4),
(3, 'images/Puma RS-X 3.webp', TRUE, 1),
(3, 'images/Puma RS-X 3_2.webp', FALSE, 2),
(3, 'images/Puma RS-X 3_3.webp', FALSE, 3),
(3, 'images/Puma RS-X 3_4.webp', FALSE, 4),
(4, 'images/Nike Air Jordan 1.jpg', TRUE, 1),
(4, 'images/Nike Air Jordan 1_2.jpg', FALSE, 2),
(4, 'images/Nike Air Jordan 1_3.jpg', FALSE, 3),
(4, 'images/Nike Air Jordan 1_4.jpg', FALSE, 4),
(5, 'images/Adidas Stan Smith.webp', TRUE, 1),
(5, 'images/Adidas Stan Smith2.webp', FALSE, 2),
(5, 'images/Adidas Stan Smith3.webp', FALSE, 3),
(5, 'images/Adidas Stan Smith4.webp', FALSE, 4),
(6, 'images/Salomon Speedcross 5.webp', TRUE, 1),
(6, 'images/Salomon Speedcross 5_2.webp', FALSE, 2),
(6, 'images/Salomon Speedcross 5_3.webp', FALSE, 3),
(6, 'images/Salomon Speedcross 5_4.webp', FALSE, 4),
(7, 'images/Asics Gel-Kayano 28.webp', TRUE, 1),
(7, 'images/Asics Gel-Kayano 282.webp', FALSE, 2),
(7, 'images/Asics Gel-Kayano 283.webp', FALSE, 3),
(7, 'images/Asics Gel-Kayano 284.webp', FALSE, 4),
(8, 'images/Converse Chuck Taylor.jpeg', TRUE, 1),
(8, 'images/Converse Chuck Taylor2.jpeg', FALSE, 2),
(8, 'images/Converse Chuck Taylor3.jpeg', FALSE, 3),
(8, 'images/Converse Chuck Taylor4.jpeg', FALSE, 4),
(9, 'images/Vans Old Skool.jpg', TRUE, 1),
(9, 'images/Vans Old Skool2.jpg', FALSE, 2),
(9, 'images/Vans Old Skool3.jpg', FALSE, 3),
(9, 'images/Vans Old Skool4.jpg', FALSE, 4),
(10, 'images/Merrell Moab 2.webp', TRUE, 1),
(10, 'images/Merrell Moab 22.webp', FALSE, 2),
(10, 'images/Merrell Moab 23.webp', FALSE, 3),
(10, 'images/Merrell Moab 24.webp', FALSE, 4),
(11, 'images/Under Armour HOVR.webp', TRUE, 1),
(11, 'images/Under Armour HOVR2.webp', FALSE, 2),
(11, 'images/Under Armour HOVR3.webp', FALSE, 3),
(11, 'images/Under Armour HOVR4.webp', FALSE, 4);

-- Вставка размеров товаров
INSERT INTO product_sizes (product_id, size, quantity) VALUES
(1, 36, 5), (1, 37, 8), (1, 38, 10), (1, 39, 12), (1, 40, 15), (1, 41, 12), (1, 42, 10), (1, 43, 8), (1, 44, 5), (1, 45, 3),
(2, 36, 4), (2, 37, 6), (2, 38, 8), (2, 39, 10), (2, 40, 12), (2, 41, 10), (2, 42, 8), (2, 43, 6), (2, 44, 4), (2, 45, 2),
(3, 36, 6), (3, 37, 8), (3, 38, 10), (3, 39, 12), (3, 40, 14), (3, 41, 12), (3, 42, 10), (3, 43, 8), (3, 44, 6), (3, 45, 4),
(4, 36, 3), (4, 37, 5), (4, 38, 7), (4, 39, 9), (4, 40, 11), (4, 41, 9), (4, 42, 7), (4, 43, 5), (4, 44, 3), (4, 45, 1),
(5, 36, 8), (5, 37, 10), (5, 38, 12), (5, 39, 14), (5, 40, 16), (5, 41, 14), (5, 42, 12), (5, 43, 10), (5, 44, 8), (5, 45, 6),
(6, 36, 4), (6, 37, 6), (6, 38, 8), (6, 39, 10), (6, 40, 12), (6, 41, 10), (6, 42, 8), (6, 43, 6), (6, 44, 4), (6, 45, 2),
(7, 36, 5), (7, 37, 7), (7, 38, 9), (7, 39, 11), (7, 40, 13), (7, 41, 11), (7, 42, 9), (7, 43, 7), (7, 44, 5), (7, 45, 3),
(8, 36, 10), (8, 37, 12), (8, 38, 14), (8, 39, 16), (8, 40, 18), (8, 41, 16), (8, 42, 14), (8, 43, 12), (8, 44, 10), (8, 45, 8),
(9, 36, 7), (9, 37, 9), (9, 38, 11), (9, 39, 13), (9, 40, 15), (9, 41, 13), (9, 42, 11), (9, 43, 9), (9, 44, 7), (9, 45, 5),
(10, 36, 3), (10, 37, 5), (10, 38, 7), (10, 39, 9), (10, 40, 11), (10, 41, 9), (10, 42, 7), (10, 43, 5), (10, 44, 3), (10, 45, 1),
(11, 36, 4), (11, 37, 6), (11, 38, 8), (11, 39, 10), (11, 40, 12), (11, 41, 10), (11, 42, 8), (11, 43, 6), (11, 44, 4), (11, 45, 2);

-- Вставка цветов товаров
INSERT INTO product_colors (product_id, color_name, color_code) VALUES
(1, 'Белый', '#FFFFFF'), (1, 'Черный', '#000000'), (1, 'Синий', '#0066CC'),
(2, 'Белый', '#FFFFFF'), (2, 'Черный', '#000000'), (2, 'Красный', '#CC0000'),
(3, 'Белый', '#FFFFFF'), (3, 'Черный', '#000000'), (3, 'Серый', '#666666'),
(4, 'Белый', '#FFFFFF'), (4, 'Черный', '#000000'), (4, 'Красный', '#CC0000'),
(5, 'Белый', '#FFFFFF'), (5, 'Зеленый', '#00CC00'), (5, 'Черный', '#000000'),
(6, 'Черный', '#000000'), (6, 'Синий', '#0066CC'), (6, 'Оранжевый', '#FF6600'),
(7, 'Белый', '#FFFFFF'), (7, 'Синий', '#0066CC'), (7, 'Серый', '#666666'),
(8, 'Белый', '#FFFFFF'), (8, 'Черный', '#000000'), (8, 'Красный', '#CC0000'),
(9, 'Белый', '#FFFFFF'), (9, 'Черный', '#000000'), (9, 'Синий', '#0066CC'),
(10, 'Коричневый', '#8B4513'), (10, 'Черный', '#000000'), (10, 'Зеленый', '#00CC00'),
(11, 'Белый', '#FFFFFF'), (11, 'Черный', '#000000'), (11, 'Красный', '#CC0000');
