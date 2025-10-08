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

// Функция для получения ID сессии
function getSessionId() {
    if (session_status() == PHP_SESSION_NONE) {
        session_start();
    }
    
    if (!isset($_SESSION['cart_session_id'])) {
        $_SESSION['cart_session_id'] = uniqid('cart_', true);
    }
    
    return $_SESSION['cart_session_id'];
}

// Функция для получения ID пользователя (если авторизован)
function getUserId() {
    if (session_status() == PHP_SESSION_NONE) {
        session_start();
    }
    
    return $_SESSION['user_id'] ?? null;
}

// Функция для добавления товара в корзину
function addToCart($productId, $size = null, $color = null, $quantity = 1) {
    $userId = getUserId();
    if (!$userId) {
        throw new Exception('Только авторизованные пользователи могут добавлять в корзину');
    }
    $sessionId = getSessionId();
    
    // Проверяем, есть ли уже такой товар в корзине
    $sql = "SELECT id, quantity FROM cart 
            WHERE product_id = :product_id 
            AND (user_id = :user_id OR session_id = :session_id)
            AND size = :size AND color = :color";
    
    $params = [
        'product_id' => $productId,
        'user_id' => $userId,
        'session_id' => $sessionId,
        'size' => $size,
        'color' => $color
    ];
    
    $existingItem = fetchOne($sql, $params);
    
    if ($existingItem) {
        // Обновляем количество
        $newQuantity = $existingItem['quantity'] + $quantity;
        $updateSql = "UPDATE cart SET quantity = :quantity, updated_at = NOW() WHERE id = :id";
        executeQuery($updateSql, [
            'quantity' => $newQuantity,
            'id' => $existingItem['id']
        ]);
        return $existingItem['id'];
    } else {
        // Добавляем новый товар
        $insertSql = "INSERT INTO cart (user_id, session_id, product_id, size, color, quantity) 
                      VALUES (:user_id, :session_id, :product_id, :size, :color, :quantity)";
        return insertAndGetId($insertSql, [
            'user_id' => $userId,
            'session_id' => $sessionId,
            'product_id' => $productId,
            'size' => $size,
            'color' => $color,
            'quantity' => $quantity
        ]);
    }
}

// Функция для получения корзины
function getCart() {
    $userId = getUserId();
    if (!$userId) {
        throw new Exception('Пользователь не авторизован');
    }
    $sessionId = getSessionId();
    
    $sql = "SELECT c.*, p.name, p.price, p.image, b.name as brand_name
            FROM cart c
            JOIN products p ON c.product_id = p.id
            LEFT JOIN brands b ON p.brand_id = b.id
            WHERE c.user_id = :user_id OR c.session_id = :session_id
            ORDER BY c.created_at DESC";
    
    $items = fetchAll($sql, [
        'user_id' => $userId,
        'session_id' => $sessionId
    ]);
    
    $total = 0;
    $totalItems = 0;
    
    foreach ($items as &$item) {
        $item['subtotal'] = $item['price'] * $item['quantity'];
        $total += $item['subtotal'];
        $totalItems += $item['quantity'];
    }
    
    return [
        'items' => $items,
        'total' => $total,
        'total_items' => $totalItems
    ];
}

// Функция для обновления количества товара в корзине
function updateCartItem($itemId, $quantity) {
    $userId = getUserId();
    if (!$userId) {
        throw new Exception('Пользователь не авторизован');
    }
    $sessionId = getSessionId();
    
    if ($quantity <= 0) {
        // Удаляем товар из корзины
        $deleteSql = "DELETE FROM cart WHERE id = :id AND (user_id = :user_id OR session_id = :session_id)";
        executeQuery($deleteSql, [
            'id' => $itemId,
            'user_id' => $userId,
            'session_id' => $sessionId
        ]);
        return true;
    }
    
    $updateSql = "UPDATE cart SET quantity = :quantity, updated_at = NOW() 
                  WHERE id = :id AND (user_id = :user_id OR session_id = :session_id)";
    
    $result = executeQuery($updateSql, [
        'quantity' => $quantity,
        'id' => $itemId,
        'user_id' => $userId,
        'session_id' => $sessionId
    ]);
    
    return $result !== false;
}

// Функция для удаления товара из корзины
function removeFromCart($itemId) {
    $userId = getUserId();
    if (!$userId) {
        throw new Exception('Пользователь не авторизован');
    }
    $sessionId = getSessionId();
    
    $deleteSql = "DELETE FROM cart WHERE id = :id AND (user_id = :user_id OR session_id = :session_id)";
    $result = executeQuery($deleteSql, [
        'id' => $itemId,
        'user_id' => $userId,
        'session_id' => $sessionId
    ]);
    
    return $result !== false;
}

// Функция для очистки корзины
function clearCart() {
    $userId = getUserId();
    if (!$userId) {
        throw new Exception('Пользователь не авторизован');
    }
    $sessionId = getSessionId();
    
    $deleteSql = "DELETE FROM cart WHERE user_id = :user_id OR session_id = :session_id";
    $result = executeQuery($deleteSql, [
        'user_id' => $userId,
        'session_id' => $sessionId
    ]);
    
    return $result !== false;
}

// Функция для переноса корзины при авторизации
function mergeCartOnLogin($userId) {
    $sessionId = getSessionId();
    
    // Обновляем товары из сессии на пользователя
    $updateSql = "UPDATE cart SET user_id = :user_id, session_id = NULL WHERE session_id = :session_id";
    executeQuery($updateSql, [
        'user_id' => $userId,
        'session_id' => $sessionId
    ]);
    
    // Удаляем дубликаты (если товар уже был у пользователя)
    $deleteDuplicatesSql = "DELETE c1 FROM cart c1
                           INNER JOIN cart c2 
                           WHERE c1.id > c2.id 
                           AND c1.user_id = c2.user_id 
                           AND c1.product_id = c2.product_id 
                           AND c1.size = c2.size 
                           AND c1.color = c2.color";
    executeQuery($deleteDuplicatesSql);
}

// Обработка запросов
$method = $_SERVER['REQUEST_METHOD'];
$action = $_GET['action'] ?? '';

try {
    switch ($method) {
        case 'GET':
            switch ($action) {
                case 'get':
                    $cart = getCart();
                    echo json_encode([
                        'success' => true,
                        'data' => $cart
                    ], JSON_UNESCAPED_UNICODE);
                    break;
                    
                default:
                    throw new Exception('Неизвестное действие');
            }
            break;
            
        case 'POST':
            $input = json_decode(file_get_contents('php://input'), true);
            
            switch ($action) {
                case 'add':
                    $productId = $input['product_id'] ?? 0;
                    $size = $input['size'] ?? null;
                    $color = $input['color'] ?? null;
                    $quantity = (int)($input['quantity'] ?? 1);
                    
                    if (!$productId) {
                        throw new Exception('ID товара не указан');
                    }
                    
                    $itemId = addToCart($productId, $size, $color, $quantity);
                    
                    echo json_encode([
                        'success' => true,
                        'message' => 'Товар добавлен в корзину',
                        'item_id' => $itemId
                    ], JSON_UNESCAPED_UNICODE);
                    break;
                    
                case 'update':
                    $itemId = $input['item_id'] ?? 0;
                    $quantity = (int)($input['quantity'] ?? 0);
                    
                    if (!$itemId) {
                        throw new Exception('ID товара в корзине не указан');
                    }
                    
                    $result = updateCartItem($itemId, $quantity);
                    
                    if ($result) {
                        echo json_encode([
                            'success' => true,
                            'message' => 'Корзина обновлена'
                        ], JSON_UNESCAPED_UNICODE);
                    } else {
                        throw new Exception('Ошибка обновления корзины');
                    }
                    break;
                    
                case 'remove':
                    $itemId = $input['item_id'] ?? 0;
                    
                    if (!$itemId) {
                        throw new Exception('ID товара в корзине не указан');
                    }
                    
                    $result = removeFromCart($itemId);
                    
                    if ($result) {
                        echo json_encode([
                            'success' => true,
                            'message' => 'Товар удален из корзины'
                        ], JSON_UNESCAPED_UNICODE);
                    } else {
                        throw new Exception('Ошибка удаления товара');
                    }
                    break;
                    
                case 'clear':
                    $result = clearCart();
                    
                    if ($result) {
                        echo json_encode([
                            'success' => true,
                            'message' => 'Корзина очищена'
                        ], JSON_UNESCAPED_UNICODE);
                    } else {
                        throw new Exception('Ошибка очистки корзины');
                    }
                    break;
                    
                case 'merge':
                    $userId = $input['user_id'] ?? 0;
                    
                    if (!$userId) {
                        throw new Exception('ID пользователя не указан');
                    }
                    
                    mergeCartOnLogin($userId);
                    
                    echo json_encode([
                        'success' => true,
                        'message' => 'Корзина перенесена'
                    ], JSON_UNESCAPED_UNICODE);
                    break;

                case 'checkout':
                    // Создание заказа из текущей корзины
                    $userId = getUserId();
                    if (!$userId) throw new Exception('Пользователь не авторизован');
                    $sessionId = getSessionId();

                    // Получаем текущие позиции корзины
                    $items = fetchAll(
                        "SELECT c.*, p.name as product_name, p.price as product_price 
                         FROM cart c JOIN products p ON c.product_id=p.id 
                         WHERE c.user_id = :uid OR c.session_id = :sid",
                        ['uid' => $userId, 'sid' => $sessionId]
                    );
                    if (!$items || !count($items)) throw new Exception('Корзина пуста');

                    // Считаем сумму
                    $total = 0;
                    foreach ($items as $it) { $total += ((float)$it['product_price']) * ((int)$it['quantity']); }

                    // Создаём заказ
                    $orderNumber = 'ORD-' . date('Ymd') . '-' . strtoupper(substr(uniqid('', true), -6));
                    $orderId = insertAndGetId(
                        "INSERT INTO orders (user_id, order_number, total_amount, status, payment_status, shipping_address, notes) 
                         VALUES (:user_id, :order_number, :total_amount, 'pending', 'pending', :shipping_address, :notes)",
                        [
                            'user_id' => $userId,
                            'order_number' => $orderNumber,
                            'total_amount' => $total,
                            'shipping_address' => $input['shipping_address'] ?? '',
                            'notes' => $input['notes'] ?? ''
                        ]
                    );

                    if (!$orderId) throw new Exception('Не удалось создать заказ');

                    // Пишем позиции
                    foreach ($items as $it) {
                        executeQuery(
                            "INSERT INTO order_items (order_id, product_id, product_name, product_price, size, color, quantity) 
                             VALUES (:order_id, :product_id, :product_name, :product_price, :size, :color, :quantity)",
                            [
                                'order_id' => $orderId,
                                'product_id' => $it['product_id'],
                                'product_name' => $it['product_name'],
                                'product_price' => $it['product_price'],
                                'size' => $it['size'],
                                'color' => $it['color'],
                                'quantity' => $it['quantity']
                            ]
                        );
                    }

                    // Очищаем корзину
                    executeQuery("DELETE FROM cart WHERE user_id = :uid OR session_id = :sid", ['uid' => $userId, 'sid' => $sessionId]);

                    echo json_encode([
                        'success' => true,
                        'message' => 'Заказ создан',
                        'data' => ['order_id' => $orderId, 'order_number' => $orderNumber]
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
