<?php
header('Content-Type: application/json; charset=utf-8');
session_start();

require_once __DIR__ . '/../config/database.php';

function requireAdmin() {
    if (!isset($_SESSION['user_id']) || $_SESSION['user_id'] != 1) {
        http_response_code(403);
        echo json_encode(['success' => false, 'message' => 'Forbidden']);
        exit;
    }
}

function json_ok($data) { echo json_encode(['success' => true, 'data' => $data]); exit; }
function json_err($msg) { http_response_code(400); echo json_encode(['success' => false, 'message' => $msg]); exit; }

try {
    requireAdmin();
    $pdo = (new Database())->getConnection();
    $action = $_GET['action'] ?? $_POST['action'] ?? '';

    if ($action === 'create_product') {
        // Поддержка multipart/form-data
        $isMultipart = isset($_SERVER['CONTENT_TYPE']) && stripos($_SERVER['CONTENT_TYPE'], 'multipart/form-data') !== false;
        if ($isMultipart) {
            $name = trim($_POST['name'] ?? '');
            $description = trim($_POST['description'] ?? '');
            $price = (float)($_POST['price'] ?? 0);
            $category_id = !empty($_POST['category_id']) ? (int)$_POST['category_id'] : null;
            $brand_id = !empty($_POST['brand_id']) ? (int)$_POST['brand_id'] : null;

            $stmt = $pdo->prepare('INSERT INTO products (name, description, price, category_id, brand_id, image, popular, in_stock) VALUES (:name, :description, :price, :category_id, :brand_id, :image, 0, 1)');
            // image: первичная картинка будет добавлена в product_images и продублирована в поле image
            $primaryImagePath = null;
            $stmt->execute([
                ':name' => $name,
                ':description' => $description,
                ':price' => $price,
                ':category_id' => $category_id,
                ':brand_id' => $brand_id,
                ':image' => $primaryImagePath
            ]);
            $productId = (int)$pdo->lastInsertId();

            // Обработка файлов изображений (до 4)
            $uploadDir = dirname(__DIR__, 2) . DIRECTORY_SEPARATOR . 'images' . DIRECTORY_SEPARATOR;
            if (!is_dir($uploadDir)) { @mkdir($uploadDir, 0777, true); }

            $saved = [];
            if (!empty($_FILES['images'])) {
                $files = $_FILES['images'];
                $count = is_array($files['name']) ? count($files['name']) : 0;
                $count = min(4, $count);
                for ($i = 0; $i < $count; $i++) {
                    if ($files['error'][$i] !== UPLOAD_ERR_OK) continue;
                    $tmpName = $files['tmp_name'][$i];
                    $origName = $files['name'][$i];
                    $ext = pathinfo($origName, PATHINFO_EXTENSION);
                    $safeBase = preg_replace('/[^a-zA-Z0-9_-]+/u', '-', pathinfo($origName, PATHINFO_FILENAME));
                    $finalName = $safeBase . '-' . uniqid() . '.' . $ext;
                    $destPath = $uploadDir . $finalName;
                    if (@move_uploaded_file($tmpName, $destPath)) {
                        $webPath = 'images/' . $finalName;
                        $saved[] = $webPath;
                        $stmtImg = $pdo->prepare('INSERT INTO product_images (product_id, image_path, is_primary, sort_order) VALUES (:pid, :path, :primary, :sort)');
                        $stmtImg->execute([
                            ':pid' => $productId,
                            ':path' => $webPath,
                            ':primary' => $i === 0 ? 1 : 0,
                            ':sort' => $i + 1
                        ]);
                    }
                }
            }

            // Обновим поле image первичной картинкой, если сохранена
            if (!empty($saved)) {
                $primaryImagePath = $saved[0];
                $pdo->prepare('UPDATE products SET image = :img WHERE id = :id')->execute([':img' => $primaryImagePath, ':id' => $productId]);
            }

            json_ok(['id' => $productId, 'images' => $saved]);
        } else {
            // Старый JSON-формат на всякий случай
            $payload = json_decode(file_get_contents('php://input'), true) ?? [];
            $stmt = $pdo->prepare('INSERT INTO products (name, description, price, category_id, brand_id, image, popular, in_stock) VALUES (:name, :description, :price, :category_id, :brand_id, :image, 0, 1)');
            $stmt->execute([
                ':name' => $payload['name'] ?? '',
                ':description' => $payload['description'] ?? '',
                ':price' => $payload['price'] ?? 0,
                ':category_id' => $payload['category_id'] ?? null,
                ':brand_id' => $payload['brand_id'] ?? null,
                ':image' => $payload['image'] ?? null
            ]);
            json_ok(['id' => $pdo->lastInsertId()]);
        }
    }

    if ($action === 'update_product') {
        $isMultipart = isset($_SERVER['CONTENT_TYPE']) && stripos($_SERVER['CONTENT_TYPE'], 'multipart/form-data') !== false;
        if ($isMultipart) {
            $id = (int)($_POST['id'] ?? 0);
            if (!$id) json_err('id required');
            $name = trim($_POST['name'] ?? '');
            $description = trim($_POST['description'] ?? '');
            $price = (float)($_POST['price'] ?? 0);
            $category_id = strlen((string)($_POST['category_id'] ?? '')) ? (int)$_POST['category_id'] : null;
            $brand_id = strlen((string)($_POST['brand_id'] ?? '')) ? (int)$_POST['brand_id'] : null;

            $stmt = $pdo->prepare('UPDATE products SET name=:name, description=:description, price=:price, category_id=:category_id, brand_id=:brand_id WHERE id=:id');
            $stmt->execute([
                ':id' => $id,
                ':name' => $name,
                ':description' => $description,
                ':price' => $price,
                ':category_id' => $category_id,
                ':brand_id' => $brand_id,
            ]);

            // Если пришли новые изображения — добавим их, не удаляя старые
            $uploadDir = dirname(__DIR__, 2) . DIRECTORY_SEPARATOR . 'images' . DIRECTORY_SEPARATOR;
            if (!is_dir($uploadDir)) { @mkdir($uploadDir, 0777, true); }
            $added = [];
            if (!empty($_FILES['images'])) {
                $files = $_FILES['images'];
                $count = is_array($files['name']) ? count($files['name']) : 0;
                $count = min(4, $count);
                // Определим текущий max sort_order
                $maxSort = 0;
                $q = $pdo->prepare('SELECT MAX(sort_order) as m FROM product_images WHERE product_id=:pid');
                $q->execute([':pid' => $id]);
                $row = $q->fetch(PDO::FETCH_ASSOC);
                if ($row && isset($row['m'])) $maxSort = (int)$row['m'];

                for ($i = 0; $i < $count; $i++) {
                    if ($files['error'][$i] !== UPLOAD_ERR_OK) continue;
                    $tmpName = $files['tmp_name'][$i];
                    $origName = $files['name'][$i];
                    $ext = pathinfo($origName, PATHINFO_EXTENSION);
                    $safeBase = preg_replace('/[^a-zA-Z0-9_-]+/u', '-', pathinfo($origName, PATHINFO_FILENAME));
                    $finalName = $safeBase . '-' . uniqid() . '.' . $ext;
                    $destPath = $uploadDir . $finalName;
                    if (@move_uploaded_file($tmpName, $destPath)) {
                        $webPath = 'images/' . $finalName;
                        $added[] = $webPath;
                        $stmtImg = $pdo->prepare('INSERT INTO product_images (product_id, image_path, is_primary, sort_order) VALUES (:pid, :path, 0, :sort)');
                        $stmtImg->execute([
                            ':pid' => $id,
                            ':path' => $webPath,
                            ':sort' => ++$maxSort
                        ]);
                    }
                }

                // Если у товара не было основного изображения, установим первое
                $chk = $pdo->prepare('SELECT image FROM products WHERE id=:id');
                $chk->execute([':id' => $id]);
                $prod = $chk->fetch(PDO::FETCH_ASSOC);
                if ($prod && empty($prod['image']) && !empty($added)) {
                    $pdo->prepare('UPDATE products SET image = :img WHERE id = :id')->execute([':img' => $added[0], ':id' => $id]);
                    // и пометим первичным если не было ни одной primary
                    $pdo->prepare('UPDATE product_images SET is_primary = 1 WHERE product_id = :pid AND image_path = :path')->execute([':pid' => $id, ':path' => $added[0]]);
                }
            }

            json_ok(true);
        } else {
            $payload = json_decode(file_get_contents('php://input'), true) ?? [];
            $id = $payload['id'] ?? null;
            if (!$id) json_err('id required');
            $stmt = $pdo->prepare('UPDATE products SET name=:name, description=:description, price=:price, category_id=:category_id, brand_id=:brand_id WHERE id=:id');
            $stmt->execute([
                ':id' => $id,
                ':name' => $payload['name'] ?? '',
                ':description' => $payload['description'] ?? '',
                ':price' => $payload['price'] ?? 0,
                ':category_id' => $payload['category_id'] ?? null,
                ':brand_id' => $payload['brand_id'] ?? null,
            ]);
            json_ok(true);
        }
    }

    if ($action === 'delete_product') {
        $payload = json_decode(file_get_contents('php://input'), true) ?? [];
        $id = $payload['id'] ?? null;
        if (!$id) json_err('id required');
        $pdo->prepare('DELETE FROM product_images WHERE product_id=?')->execute([$id]);
        $pdo->prepare('DELETE FROM product_sizes WHERE product_id=?')->execute([$id]);
        $pdo->prepare('DELETE FROM product_colors WHERE product_id=?')->execute([$id]);
        $pdo->prepare('DELETE FROM products WHERE id=?')->execute([$id]);
        json_ok(true);
    }

    if ($action === 'orders') {
        $stmt = $pdo->query('SELECT id, order_number, total_amount, status FROM orders ORDER BY id DESC');
        json_ok($stmt->fetchAll(PDO::FETCH_ASSOC));
    }

    if ($action === 'create_brand') {
        $isMultipart = isset($_SERVER['CONTENT_TYPE']) && stripos($_SERVER['CONTENT_TYPE'], 'multipart/form-data') !== false;
        if ($isMultipart) {
            $name = trim($_POST['name'] ?? '');
            if ($name === '') json_err('name required');
            $logoPath = null;
            // загрузка файла лого
            if (!empty($_FILES['logo']) && $_FILES['logo']['error'] === UPLOAD_ERR_OK) {
                $uploadDir = dirname(__DIR__, 2) . DIRECTORY_SEPARATOR . 'images' . DIRECTORY_SEPARATOR . 'brands' . DIRECTORY_SEPARATOR;
                if (!is_dir($uploadDir)) { @mkdir($uploadDir, 0777, true); }
                $orig = $_FILES['logo']['name'];
                $ext = pathinfo($orig, PATHINFO_EXTENSION);
                $safeBase = preg_replace('/[^a-zA-Z0-9_-]+/u', '-', pathinfo($orig, PATHINFO_FILENAME));
                $final = $safeBase . '-' . uniqid() . '.' . $ext;
                $dest = $uploadDir . $final;
                if (@move_uploaded_file($_FILES['logo']['tmp_name'], $dest)) {
                    $logoPath = 'images/brands/' . $final;
                }
            }
            $stmt = $pdo->prepare('INSERT INTO brands (name, logo) VALUES (:name, :logo)');
            $stmt->execute([':name' => $name, ':logo' => $logoPath]);
            json_ok(['id' => $pdo->lastInsertId(), 'name' => $name, 'logo' => $logoPath]);
        } else {
            $payload = json_decode(file_get_contents('php://input'), true) ?? [];
            $name = trim($payload['name'] ?? '');
            if ($name === '') json_err('name required');
            $stmt = $pdo->prepare('INSERT INTO brands (name, logo) VALUES (:name, :logo)');
            $stmt->execute([':name' => $name, ':logo' => $payload['logo'] ?? null]);
            json_ok(['id' => $pdo->lastInsertId(), 'name' => $name]);
        }
    }

    if ($action === 'delete_brand') {
        $payload = json_decode(file_get_contents('php://input'), true) ?? [];
        $id = $payload['id'] ?? null;
        if (!$id) json_err('id required');
        $pdo->prepare('DELETE FROM brands WHERE id=?')->execute([$id]);
        json_ok(true);
    }

    if ($action === 'update_order_status') {
        $payload = json_decode(file_get_contents('php://input'), true) ?? [];
        $id = $payload['id'] ?? null;
        $status = $payload['status'] ?? 'pending';
        if (!$id) json_err('id required');
        // Разрешенные статусы: pending (на рассмотрении), cancelled (отклонен), processing (принят)
        if (!in_array($status, ['pending', 'cancelled', 'processing'], true)) json_err('bad status');
        $stmt = $pdo->prepare('UPDATE orders SET status=:status WHERE id=:id');
        $stmt->execute([':status' => $status, ':id' => $id]);
        json_ok(true);
    }

    json_err('unknown action');
} catch (Throwable $e) {
    http_response_code(500);
    echo json_encode(['success' => false, 'message' => $e->getMessage()]);
}


