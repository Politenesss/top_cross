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

// Функция для хеширования пароля
function hashPassword($password) {
    return password_hash($password, PASSWORD_DEFAULT);
}

// Функция для проверки пароля
function verifyPassword($password, $hash) {
    return password_verify($password, $hash);
}

// Функция для генерации токена
function generateToken($userId) {
    return base64_encode($userId . ':' . time() . ':' . uniqid());
}

// Функция для регистрации пользователя
function registerUser($email, $password, $firstName = '', $lastName = '', $phone = '') {
    // Проверяем, существует ли пользователь
    $checkSql = "SELECT id FROM users WHERE email = :email";
    $existingUser = fetchOne($checkSql, ['email' => $email]);
    
    if ($existingUser) {
        throw new Exception('Пользователь с таким email уже существует');
    }
    
    // Создаем нового пользователя
    $insertSql = "INSERT INTO users (email, password, first_name, last_name, phone) 
                  VALUES (:email, :password, :first_name, :last_name, :phone)";
    
    $userId = insertAndGetId($insertSql, [
        'email' => $email,
        'password' => hashPassword($password),
        'first_name' => $firstName,
        'last_name' => $lastName,
        'phone' => $phone
    ]);
    
    if (!$userId) {
        throw new Exception('Ошибка создания пользователя');
    }
    
    return $userId;
}

// Функция для авторизации пользователя
function loginUser($email, $password) {
    $sql = "SELECT id, email, password, first_name, last_name, phone, address 
            FROM users WHERE email = :email";
    
    $user = fetchOne($sql, ['email' => $email]);
    
    if (!$user) {
        throw new Exception('Пользователь не найден');
    }
    
    if (!verifyPassword($password, $user['password'])) {
        throw new Exception('Неверный пароль');
    }
    
    // Удаляем пароль из результата
    unset($user['password']);
    
    // Устанавливаем сессию
    if (session_status() == PHP_SESSION_NONE) {
        session_start();
    }
    
    $_SESSION['user_id'] = $user['id'];
    $_SESSION['user_email'] = $user['email'];
    $_SESSION['user_name'] = $user['first_name'] . ' ' . $user['last_name'];
    
    return $user;
}

// Функция для выхода пользователя
function logoutUser() {
    if (session_status() == PHP_SESSION_NONE) {
        session_start();
    }
    
    // Очищаем сессию
    session_destroy();
    
    return true;
}

// Функция для получения текущего пользователя
function getCurrentUser() {
    if (session_status() == PHP_SESSION_NONE) {
        session_start();
    }
    
    if (!isset($_SESSION['user_id'])) {
        return null;
    }
    
    $sql = "SELECT id, email, first_name, last_name, phone, address, created_at 
            FROM users WHERE id = :id";
    
    $user = fetchOne($sql, ['id' => $_SESSION['user_id']]);
    
    if ($user) {
        $user['name'] = trim($user['first_name'] . ' ' . $user['last_name']);
    }
    
    return $user;
}

// Функция для обновления профиля пользователя
function updateUserProfile($userId, $data) {
    $allowedFields = ['first_name', 'last_name', 'phone', 'address'];
    $updateFields = [];
    $params = ['id' => $userId];
    
    foreach ($allowedFields as $field) {
        if (isset($data[$field])) {
            $updateFields[] = "$field = :$field";
            $params[$field] = $data[$field];
        }
    }
    
    if (empty($updateFields)) {
        throw new Exception('Нет данных для обновления');
    }
    
    $sql = "UPDATE users SET " . implode(', ', $updateFields) . ", updated_at = NOW() WHERE id = :id";
    
    $result = executeQuery($sql, $params);
    
    return $result !== false;
}

// Функция для смены пароля
function changePassword($userId, $currentPassword, $newPassword) {
    // Проверяем текущий пароль
    $sql = "SELECT password FROM users WHERE id = :id";
    $user = fetchOne($sql, ['id' => $userId]);
    
    if (!$user || !verifyPassword($currentPassword, $user['password'])) {
        throw new Exception('Неверный текущий пароль');
    }
    
    // Обновляем пароль
    $updateSql = "UPDATE users SET password = :password, updated_at = NOW() WHERE id = :id";
    $result = executeQuery($updateSql, [
        'id' => $userId,
        'password' => hashPassword($newPassword)
    ]);
    
    return $result !== false;
}

// Обработка запросов
$method = $_SERVER['REQUEST_METHOD'];
$action = $_GET['action'] ?? '';

try {
    switch ($method) {
        case 'GET':
            switch ($action) {
                case 'me':
                    $user = getCurrentUser();
                    
                    if ($user) {
                        echo json_encode([
                            'success' => true,
                            'data' => $user
                        ], JSON_UNESCAPED_UNICODE);
                    } else {
                        echo json_encode([
                            'success' => false,
                            'message' => 'Пользователь не авторизован'
                        ], JSON_UNESCAPED_UNICODE);
                    }
                    break;
                    
                default:
                    throw new Exception('Неизвестное действие');
            }
            break;
            
        case 'POST':
            $input = json_decode(file_get_contents('php://input'), true);
            
            switch ($action) {
                case 'register':
                    $email = $input['email'] ?? '';
                    $password = $input['password'] ?? '';
                    $firstName = $input['first_name'] ?? '';
                    $lastName = $input['last_name'] ?? '';
                    $phone = $input['phone'] ?? '';
                    
                    if (empty($email) || empty($password)) {
                        throw new Exception('Email и пароль обязательны');
                    }
                    
                    if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
                        throw new Exception('Некорректный email');
                    }
                    
                    if (strlen($password) < 6) {
                        throw new Exception('Пароль должен содержать минимум 6 символов');
                    }
                    
                    // Регистрация
                    $userId = registerUser($email, $password, $firstName, $lastName, $phone);
                    
                    // Автоматическая авторизация после регистрации
                    $sql = "SELECT id, email, first_name, last_name, phone, address FROM users WHERE id = :id";
                    $user = fetchOne($sql, ['id' => $userId]);
                    
                    if (session_status() == PHP_SESSION_NONE) {
                        session_start();
                    }
                    $_SESSION['user_id'] = $user['id'];
                    $_SESSION['user_email'] = $user['email'];
                    $_SESSION['user_name'] = trim(($user['first_name'] ?? '') . ' ' . ($user['last_name'] ?? ''));
                    
                    echo json_encode([
                        'success' => true,
                        'message' => 'Пользователь успешно зарегистрирован',
                        'data' => $user
                    ], JSON_UNESCAPED_UNICODE);
                    break;
                    
                case 'login':
                    $email = $input['email'] ?? '';
                    $password = $input['password'] ?? '';
                    
                    if (empty($email) || empty($password)) {
                        throw new Exception('Email и пароль обязательны');
                    }
                    
                    $user = loginUser($email, $password);
                    
                    echo json_encode([
                        'success' => true,
                        'message' => 'Успешная авторизация',
                        'data' => $user
                    ], JSON_UNESCAPED_UNICODE);
                    break;
                    
                case 'logout':
                    logoutUser();
                    
                    echo json_encode([
                        'success' => true,
                        'message' => 'Успешный выход'
                    ], JSON_UNESCAPED_UNICODE);
                    break;
                    
                case 'update':
                    $user = getCurrentUser();
                    
                    if (!$user) {
                        throw new Exception('Пользователь не авторизован');
                    }
                    
                    $result = updateUserProfile($user['id'], $input);
                    
                    if ($result) {
                        echo json_encode([
                            'success' => true,
                            'message' => 'Профиль обновлен'
                        ], JSON_UNESCAPED_UNICODE);
                    } else {
                        throw new Exception('Ошибка обновления профиля');
                    }
                    break;
                    
                case 'change-password':
                    $user = getCurrentUser();
                    
                    if (!$user) {
                        throw new Exception('Пользователь не авторизован');
                    }
                    
                    $currentPassword = $input['current_password'] ?? '';
                    $newPassword = $input['new_password'] ?? '';
                    
                    if (empty($currentPassword) || empty($newPassword)) {
                        throw new Exception('Текущий и новый пароль обязательны');
                    }
                    
                    if (strlen($newPassword) < 6) {
                        throw new Exception('Новый пароль должен содержать минимум 6 символов');
                    }
                    
                    $result = changePassword($user['id'], $currentPassword, $newPassword);
                    
                    if ($result) {
                        echo json_encode([
                            'success' => true,
                            'message' => 'Пароль изменен'
                        ], JSON_UNESCAPED_UNICODE);
                    } else {
                        throw new Exception('Ошибка смены пароля');
                    }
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
