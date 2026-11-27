<?php
declare(strict_types=1);

function gate_config(): array
{
    static $config = null;
    if (is_array($config)) return $config;
    $path = getenv('GATEFIVE_CONFIG') ?: dirname(__DIR__, 2) . '/.gatefive-config.php';
    if (!is_file($path)) throw new RuntimeException('Private configuration is missing.');
    $loaded = require $path;
    if (!is_array($loaded)) throw new RuntimeException('Private configuration is invalid.');
    foreach (['database_path', 'public_root', 'site_origin', 'base_path', 'session_name'] as $key) {
        if (!isset($loaded[$key]) || !is_string($loaded[$key]) || $loaded[$key] === '') throw new RuntimeException('Private configuration is incomplete.');
    }
    if (!isset($loaded['message_retention_days']) || !is_int($loaded['message_retention_days']) || $loaded['message_retention_days'] !== 90) throw new RuntimeException('The approved message retention period must be 90 days.');
    if ($loaded['database_path'][0] !== '/' || !str_starts_with($loaded['site_origin'], 'https://') && !str_starts_with($loaded['site_origin'], 'http://127.0.0.1:')) {
        throw new RuntimeException('Private configuration has unsafe paths or origin.');
    }
    $documentRootValue = (string) ($_SERVER['DOCUMENT_ROOT'] ?? '');
    $documentRoot = $documentRootValue === '' ? false : realpath($documentRootValue);
    $parent = realpath(dirname($loaded['database_path']));
    $publicRoot = realpath($loaded['public_root']);
    if ($loaded['public_root'][0] !== '/' || $publicRoot === false || !is_dir($publicRoot)) throw new RuntimeException('Public installation directory is missing.');
    $publicHtml = dirname($publicRoot);
    if ($parent !== false && ($parent === $publicHtml || str_starts_with($parent . '/', $publicHtml . '/'))) throw new RuntimeException('Database must be outside public_html.');
    if ($documentRoot !== false && $parent !== false && ($parent === $documentRoot || str_starts_with($parent . '/', $documentRoot . '/'))) {
        throw new RuntimeException('Database must be outside the public document root.');
    }
    $config = $loaded;
    return $config;
}

function gate_db(): PDO
{
    static $db = null;
    if ($db instanceof PDO) return $db;
    $path = gate_config()['database_path'];
    $directory = dirname($path);
    if (!is_dir($directory)) throw new RuntimeException('Private database directory is missing.');
    $db = new PDO('sqlite:' . $path, null, null, [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION, PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC]);
    $db->exec('PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 5000; PRAGMA journal_mode = WAL; PRAGMA secure_delete = ON;');
    return $db;
}

function gate_id(): string { return bin2hex(random_bytes(16)); }

function gate_json(array $body, int $status = 200): never
{
    http_response_code($status);
    header('Content-Type: application/json; charset=utf-8');
    header('Cache-Control: no-store, max-age=0');
    header('X-Content-Type-Options: nosniff');
    header('X-Robots-Tag: noindex, nofollow');
    echo json_encode($body, JSON_UNESCAPED_SLASHES | JSON_INVALID_UTF8_SUBSTITUTE);
    exit;
}

function gate_error(string $message, int $status): never { gate_json(['error' => $message], $status); }

function gate_input(int $maxBytes = 8192): array
{
    if (strtolower(trim(explode(';', (string) ($_SERVER['CONTENT_TYPE'] ?? ''))[0])) !== 'application/json') gate_error('JSON content type required.', 415);
    $length = (int) ($_SERVER['CONTENT_LENGTH'] ?? 0);
    if ($length > $maxBytes) gate_error('Request too large.', 413);
    $raw = file_get_contents('php://input', false, null, 0, $maxBytes + 1);
    if (!is_string($raw) || strlen($raw) > $maxBytes) gate_error('Request too large.', 413);
    $decoded = json_decode($raw, true);
    if (!is_array($decoded) || array_is_list($decoded)) gate_error('Invalid JSON object.', 400);
    return $decoded;
}

function gate_text(mixed $value, int $max, bool $required = true): string
{
    if (!is_string($value) || strlen($value) > $max) gate_error('Invalid text field.', 400);
    $text = trim($value);
    if ($required && $text === '') gate_error('Required text field is empty.', 400);
    if (preg_match('/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/', $text)) gate_error('Invalid control characters.', 400);
    return $text;
}

function gate_audit(string $actorType, ?string $actorId, string $action, ?string $targetType = null, ?string $targetId = null): void
{
    $query = gate_db()->prepare('INSERT INTO audit_events (id,actor_type,actor_id,action,target_type,target_id) VALUES (?,?,?,?,?,?)');
    $query->execute([gate_id(), $actorType, $actorId, $action, $targetType, $targetId]);
}

function gate_control(string $name): bool
{
    $allowed = ['relay_paused','outbound_paused','models_paused','publication_paused','maintenance_mode'];
    if (!in_array($name, $allowed, true)) return true;
    $value = gate_db()->query('SELECT ' . $name . ' FROM system_controls WHERE id = 1')->fetchColumn();
    return $value === false || (int) $value !== 0;
}

function gate_rate(string $bucket, int $limit, int $seconds): bool
{
    $db = gate_db();
    $now = time();
    $db->exec('BEGIN IMMEDIATE');
    try {
        $query = $db->prepare('SELECT count,resets_at FROM rate_limits WHERE bucket = ?');
        $query->execute([$bucket]);
        $row = $query->fetch();
        $count = $row && (int) $row['resets_at'] > $now ? (int) $row['count'] + 1 : 1;
        $reset = $row && (int) $row['resets_at'] > $now ? (int) $row['resets_at'] : $now + $seconds;
        $write = $db->prepare('INSERT INTO rate_limits (bucket,count,resets_at) VALUES (?,?,?) ON CONFLICT(bucket) DO UPDATE SET count=excluded.count,resets_at=excluded.resets_at');
        $write->execute([$bucket, $count, $reset]);
        $db->commit();
        return $count > $limit;
    } catch (Throwable $error) {
        $db->rollBack();
        throw $error;
    }
}

function gate_same_origin(): bool
{
    $origin = (string) ($_SERVER['HTTP_ORIGIN'] ?? '');
    return $origin !== '' && hash_equals(gate_config()['site_origin'], $origin);
}

function gate_session(): void
{
    if (session_status() === PHP_SESSION_ACTIVE) return;
    $name = gate_config()['session_name'];
    if (!preg_match('/^[A-Za-z0-9_-]{1,64}$/', $name)) throw new RuntimeException('Unsafe session name.');
    $sessionDirectory = dirname(gate_config()['database_path']) . '/sessions';
    if (!is_dir($sessionDirectory) && !mkdir($sessionDirectory, 0700, true) && !is_dir($sessionDirectory)) throw new RuntimeException('Private session directory is unavailable.');
    session_save_path($sessionDirectory);
    ini_set('session.use_strict_mode', '1');
    ini_set('session.use_only_cookies', '1');
    session_name($name);
    session_set_cookie_params(['lifetime' => 0, 'path' => gate_config()['base_path'] . '/operator/', 'secure' => str_starts_with(gate_config()['site_origin'], 'https://'), 'httponly' => true, 'samesite' => 'Strict']);
    session_start();
}

function gate_operator(): array
{
    gate_session();
    $id = $_SESSION['operator_id'] ?? null;
    if (!is_string($id) || time() - (int) ($_SESSION['last_activity'] ?? 0) > 1800 || time() - (int) ($_SESSION['issued_at'] ?? 0) > 28800) gate_error('Unauthorized.', 401);
    $query = gate_db()->prepare('SELECT id,username,role,can_approve FROM observatory_members WHERE id=? AND active=1');
    $query->execute([$id]);
    $operator = $query->fetch();
    if (!$operator) gate_error('Unauthorized.', 401);
    $_SESSION['last_activity'] = time();
    return $operator;
}

function gate_require_role(array $roles): array
{
    $operator = gate_operator();
    if (!in_array($operator['role'], $roles, true)) gate_error('Forbidden.', 403);
    return $operator;
}

function gate_csrf(): void
{
    if (!gate_same_origin() || !is_string($_SESSION['csrf'] ?? null) || !hash_equals($_SESSION['csrf'], (string) ($_SERVER['HTTP_X_CSRF_TOKEN'] ?? ''))) gate_error('Forbidden.', 403);
}

function gate_agent(string $scope): array
{
    $authorization = (string) ($_SERVER['HTTP_AUTHORIZATION'] ?? '');
    if (!preg_match('/^Bearer (g5_[A-Za-z0-9_-]{40,100})$/', $authorization, $matches)) gate_error('Unauthorized.', 401);
    $hash = hash('sha256', $matches[1]);
    $query = gate_db()->prepare("SELECT a.id,a.display_name,a.scopes_json,a.rate_limit_per_hour FROM agent_credentials c JOIN agents a ON a.id=c.agent_id WHERE c.token_hash=? AND c.revoked_at IS NULL AND (c.expires_at IS NULL OR c.expires_at > datetime('now')) AND a.status='active'");
    $query->execute([$hash]);
    $agent = $query->fetch();
    if (!$agent || !in_array($scope, json_decode($agent['scopes_json'], true) ?: [], true)) gate_error('Unauthorized.', 401);
    return $agent;
}
