<?php
header('Content-Type: application/json; charset=utf-8');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Authorization');

// Обработка preflight запросов
if ($_SERVER['REQUEST_METHOD'] == 'OPTIONS') {
    http_response_code(200);
    exit();
}

require_once '../config/database.php';

// Функция для получения товаров с фильтрацией
function getProducts($filters = []) {
    $sql = "SELECT p.*, c.name as category_name, c.slug as category_slug, b.name as brand_name 
            FROM products p 
            LEFT JOIN categories c ON p.category_id = c.id 
            LEFT JOIN brands b ON p.brand_id = b.id 
            WHERE 1=1";
    
    $params = [];
    
    // Фильтр по категории
    if (!empty($filters['category'])) {
        $sql .= " AND c.slug = :category";
        $params['category'] = $filters['category'];
    }
    
    // Фильтр по бренду
    if (!empty($filters['brand'])) {
        $sql .= " AND b.name = :brand";
        $params['brand'] = $filters['brand'];
    }
    
    // Фильтр по цене
    if (!empty($filters['min_price'])) {
        $sql .= " AND p.price >= :min_price";
        $params['min_price'] = $filters['min_price'];
    }
    
    if (!empty($filters['max_price'])) {
        $sql .= " AND p.price <= :max_price";
        $params['max_price'] = $filters['max_price'];
    }
    
    // Поиск по названию
    if (!empty($filters['search'])) {
        $sql .= " AND (p.name LIKE :search OR p.description LIKE :search)";
        $params['search'] = '%' . $filters['search'] . '%';
    }
    
    // Только популярные товары
    if (!empty($filters['popular']) && $filters['popular'] == 'true') {
        $sql .= " AND p.popular = 1";
    }
    
    // Сортировка
    $sort = $filters['sort'] ?? 'created_at';
    $order = $filters['order'] ?? 'DESC';
    
    switch ($sort) {
        case 'price_asc':
            $sql .= " ORDER BY p.price ASC";
            break;
        case 'price_desc':
            $sql .= " ORDER BY p.price DESC";
            break;
        case 'name':
            $sql .= " ORDER BY p.name ASC";
            break;
        case 'popular':
            $sql .= " ORDER BY p.popular DESC, p.created_at DESC";
            break;
        default:
            $sql .= " ORDER BY p.created_at DESC";
    }
    
    // Пагинация (важно не биндить LIMIT/OFFSET параметрами во избежание ошибок PDO)
    $page = max(1, (int)($filters['page'] ?? 1));
    $limit = max(1, min(100, (int)($filters['limit'] ?? 12)));
    $offset = max(0, ($page - 1) * $limit);
    
    $sql .= " LIMIT $limit OFFSET $offset";
    
    $products = fetchAll($sql, $params);
    
    // Добавляем изображения для каждого товара
    foreach ($products as &$product) {
        $product['images'] = getProductImages($product['id']);
        $product['sizes'] = getProductSizes($product['id']);
        $product['colors'] = getProductColors($product['id']);
    }
    
    return $products;
}

// Функция для получения изображений товара
function getProductImages($productId) {
    $sql = "SELECT image_path, is_primary, sort_order 
            FROM product_images 
            WHERE product_id = :product_id 
            ORDER BY sort_order ASC";
    
    return fetchAll($sql, ['product_id' => $productId]);
}

// Функция для получения размеров товара
function getProductSizes($productId) {
    $sql = "SELECT size, quantity 
            FROM product_sizes 
            WHERE product_id = :product_id AND quantity > 0 
            ORDER BY size ASC";
    
    return fetchAll($sql, ['product_id' => $productId]);
}

// Функция для получения цветов товара
function getProductColors($productId) {
    $sql = "SELECT color_name, color_code 
            FROM product_colors 
            WHERE product_id = :product_id 
            ORDER BY color_name ASC";
    
    return fetchAll($sql, ['product_id' => $productId]);
}

// Функция для получения одного товара по ID
function getProductById($id) {
    $sql = "SELECT p.*, c.name as category_name, c.slug as category_slug, b.name as brand_name 
            FROM products p 
            LEFT JOIN categories c ON p.category_id = c.id 
            LEFT JOIN brands b ON p.brand_id = b.id 
            WHERE p.id = :id";
    
    $product = fetchOne($sql, ['id' => $id]);
    
    if ($product) {
        $product['images'] = getProductImages($product['id']);
        $product['sizes'] = getProductSizes($product['id']);
        $product['colors'] = getProductColors($product['id']);
    }
    
    return $product;
}

// Функция для получения категорий
function getCategories() {
    $sql = "SELECT * FROM categories ORDER BY name ASC";
    return fetchAll($sql);
}

// Функция для получения брендов
function getBrands() {
    $sql = "SELECT * FROM brands ORDER BY name ASC";
    return fetchAll($sql);
}

// Функция для получения похожих товаров
function getRelatedProducts($productId, $categoryId, $limit = 4) {
    $sql = "SELECT p.*, c.name as category_name, b.name as brand_name 
            FROM products p 
            LEFT JOIN categories c ON p.category_id = c.id 
            LEFT JOIN brands b ON p.brand_id = b.id 
            WHERE p.category_id = :category_id AND p.id != :product_id 
            ORDER BY p.popular DESC, p.created_at DESC 
            LIMIT :limit";
    
    $params = [
        'category_id' => $categoryId,
        'product_id' => $productId,
        'limit' => $limit
    ];
    
    $products = fetchAll($sql, $params);
    
    // Добавляем изображения для каждого товара
    foreach ($products as &$product) {
        $product['images'] = getProductImages($product['id']);
    }
    
    return $products;
}

// Обработка запросов
$method = $_SERVER['REQUEST_METHOD'];
$action = $_GET['action'] ?? '';

try {
    switch ($method) {
        case 'GET':
            switch ($action) {
                case 'list':
                    $filters = [
                        'category' => $_GET['category'] ?? '',
                        'brand' => $_GET['brand'] ?? '',
                        'min_price' => $_GET['min_price'] ?? '',
                        'max_price' => $_GET['max_price'] ?? '',
                        'search' => $_GET['search'] ?? '',
                        'popular' => $_GET['popular'] ?? '',
                        'sort' => $_GET['sort'] ?? '',
                        'order' => $_GET['order'] ?? '',
                        'page' => $_GET['page'] ?? 1,
                        'limit' => $_GET['limit'] ?? 12
                    ];
                    
                    $products = getProducts($filters);
                    echo json_encode([
                        'success' => true,
                        'data' => $products,
                        'count' => count($products)
                    ], JSON_UNESCAPED_UNICODE);
                    break;
                    
                case 'get':
                    $id = $_GET['id'] ?? 0;
                    if (!$id) {
                        throw new Exception('ID товара не указан');
                    }
                    
                    $product = getProductById($id);
                    if (!$product) {
                        throw new Exception('Товар не найден');
                    }
                    
                    echo json_encode([
                        'success' => true,
                        'data' => $product
                    ], JSON_UNESCAPED_UNICODE);
                    break;
                    
                case 'categories':
                    $categories = getCategories();
                    echo json_encode([
                        'success' => true,
                        'data' => $categories
                    ], JSON_UNESCAPED_UNICODE);
                    break;
                    
                case 'brands':
                    $brands = getBrands();
                    echo json_encode([
                        'success' => true,
                        'data' => $brands
                    ], JSON_UNESCAPED_UNICODE);
                    break;
                    
                case 'related':
                    $id = $_GET['id'] ?? 0;
                    $categoryId = $_GET['category_id'] ?? 0;
                    $limit = $_GET['limit'] ?? 4;
                    
                    if (!$id || !$categoryId) {
                        throw new Exception('ID товара и категории не указаны');
                    }
                    
                    $products = getRelatedProducts($id, $categoryId, $limit);
                    echo json_encode([
                        'success' => true,
                        'data' => $products
                    ], JSON_UNESCAPED_UNICODE);
                    break;
                    
                default:
                    throw new Exception('Неизвестное действие');
            }
            break;
            
        default:
            throw new Exception('Метод не поддерживается');
    }
} catch (Exception $e) {
    http_response_code(400);
    echo json_encode([
        'success' => false,
        'message' => $e->getMessage()
    ], JSON_UNESCAPED_UNICODE);
}
?>
