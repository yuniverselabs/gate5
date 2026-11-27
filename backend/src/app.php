<?php
declare(strict_types=1);

require __DIR__ . '/bootstrap.php';

function gate_method(string $expected): void
{
    if (($_SERVER['REQUEST_METHOD'] ?? '') !== $expected) gate_error('Method not allowed.', 405);
}

function gate_private_write(array $roles): array
{
    $operator = gate_require_role($roles);
    gate_csrf();
    return $operator;
}

function gate_gallery_list(): never
{
    gate_method('GET');
    $raw = $_GET['page'] ?? '1';
    if (!is_string($raw) || !preg_match('/^[1-9][0-9]{0,5}$/', $raw)) gate_error('Invalid page.', 400);
    $page = (int) $raw;
    $filter = $_GET['installation'] ?? 'all';
    if (!is_string($filter) || !in_array($filter, ['all','gate-five','other-shore'], true)) gate_error('Invalid filter.', 400);
    $where = "status='published' AND visibility='public'" . ($filter === 'all' ? '' : ' AND installation=?');
    $params = $filter === 'all' ? [] : [$filter];
    $count = gate_db()->prepare('SELECT COUNT(*) FROM gallery_artworks WHERE ' . $where);
    $count->execute($params);
    $total = (int) $count->fetchColumn();
    $query = gate_db()->prepare('SELECT slug,title,description,installation,image_path,thumbnail_path,alt_text,method_summary,published_at FROM gallery_artworks WHERE ' . $where . ' ORDER BY published_at DESC,id DESC LIMIT 24 OFFSET ?');
    $offset = ($page - 1) * 24;
    $index = 1;
    foreach ($params as $param) $query->bindValue($index++, $param, PDO::PARAM_STR);
    $query->bindValue($index, $offset, PDO::PARAM_INT);
    $query->execute();
    gate_json(['items' => $query->fetchAll(), 'page' => $page, 'page_size' => 24, 'total' => $total, 'pages' => max(1, (int) ceil($total / 24))]);
}

function gate_gallery_detail(string $slug): never
{
    gate_method('GET');
    $query = gate_db()->prepare("SELECT slug,title,description,installation,image_path,thumbnail_path,alt_text,method_summary,published_at FROM gallery_artworks WHERE slug=? AND status='published' AND visibility='public'");
    $query->execute([$slug]);
    $item = $query->fetch();
    if (!$item) gate_error('Not found.', 404);
    gate_json(['artwork' => $item]);
}

function gate_public_art_events(): never
{
    gate_method('GET');
    $query = gate_db()->query("SELECT kind FROM art_events WHERE public_approved=1 AND kind IN ('message.received','response.approved','message.revised','message.retracted') ORDER BY created_at DESC,id DESC LIMIT 50");
    $kinds = array_reverse(array_column($query->fetchAll(), 'kind'));
    gate_json(['events' => array_map(static fn(string $kind, int $sequence): array => ['kind' => $kind, 'sequence' => $sequence], $kinds, array_keys($kinds))]);
}

function gate_login(): never
{
    gate_method('POST');
    if (!gate_same_origin()) gate_error('Forbidden.', 403);
    $input = gate_input(1024);
    $username = gate_text($input['username'] ?? null, 80);
    $password = gate_text($input['password'] ?? null, 256);
    $ip = (string) ($_SERVER['REMOTE_ADDR'] ?? 'unknown');
    if (gate_rate('login:' . hash('sha256', $ip), 5, 900)) gate_error('Too many attempts.', 429);
    $query = gate_db()->prepare('SELECT id,password_hash FROM observatory_members WHERE username=? AND active=1');
    $query->execute([$username]);
    $operator = $query->fetch();
    if (!$operator || !password_verify($password, $operator['password_hash'])) {
        gate_audit('system', null, 'operator.login_denied');
        gate_error('Invalid credentials.', 401);
    }
    gate_session();
    session_regenerate_id(true);
    $_SESSION['operator_id'] = $operator['id'];
    $_SESSION['issued_at'] = time();
    $_SESSION['last_activity'] = time();
    $_SESSION['csrf'] = bin2hex(random_bytes(32));
    gate_audit('operator', $operator['id'], 'operator.login');
    gate_json(['ok' => true, 'csrf' => $_SESSION['csrf']]);
}

function gate_operator_routes(string $path): never
{
    if ($path === '/login') gate_login();
    if ($path === '/me') {
        gate_method('GET');
        $operator = gate_operator();
        gate_json(['operator' => $operator, 'csrf' => $_SESSION['csrf'] ?? '']);
    }
    if ($path === '/logout') {
        gate_method('POST');
        $operator = gate_private_write(['owner','curator','viewer']);
        gate_audit('operator', $operator['id'], 'operator.logout');
        $_SESSION = [];
        session_destroy();
        gate_json(['ok' => true]);
    }
    if ($path === '/password') {
        gate_method('POST');
        $operator = gate_private_write(['owner','curator','viewer']);
        $input = gate_input(1024);
        $current = gate_text($input['current_password'] ?? null, 256);
        $replacement = gate_text($input['new_password'] ?? null, 256);
        if (strlen($replacement) < 16) gate_error('New password must be at least 16 characters.', 400);
        $query = gate_db()->prepare('SELECT password_hash FROM observatory_members WHERE id=?');
        $query->execute([$operator['id']]);
        if (!password_verify($current, (string) $query->fetchColumn())) gate_error('Current password is incorrect.', 403);
        gate_db()->prepare('UPDATE observatory_members SET password_hash=? WHERE id=?')->execute([password_hash($replacement, PASSWORD_DEFAULT), $operator['id']]);
        session_regenerate_id(true);
        $_SESSION['csrf'] = bin2hex(random_bytes(32));
        gate_audit('operator', $operator['id'], 'operator.password_change');
        gate_json(['ok' => true, 'csrf' => $_SESSION['csrf']]);
    }
    if ($path === '/controls') {
        if (($_SERVER['REQUEST_METHOD'] ?? '') === 'GET') {
            gate_require_role(['owner']);
            gate_json(['controls' => gate_db()->query('SELECT relay_paused,outbound_paused,models_paused,publication_paused,maintenance_mode,updated_at FROM system_controls WHERE id=1')->fetch()]);
        }
        gate_method('POST');
        $operator = gate_private_write(['owner']);
        $input = gate_input(1024);
        $name = $input['name'] ?? null;
        if (!is_string($name) || !in_array($name, ['relay_paused','outbound_paused','models_paused','publication_paused','maintenance_mode'], true) || !is_bool($input['paused'] ?? null)) gate_error('Invalid control.', 400);
        $query = gate_db()->prepare('UPDATE system_controls SET ' . $name . "=?,updated_by=?,updated_at=datetime('now') WHERE id=1");
        $query->execute([$input['paused'] ? 1 : 0, $operator['id']]);
        gate_audit('operator', $operator['id'], 'control.' . $name, 'system_controls', '1');
        gate_json(['ok' => true]);
    }
    if ($path === '/agents') {
        if (($_SERVER['REQUEST_METHOD'] ?? '') === 'GET') {
            gate_require_role(['owner']);
            gate_json(['agents' => gate_db()->query('SELECT id,display_name,status,scopes_json,rate_limit_per_hour,created_at FROM agents ORDER BY created_at DESC')->fetchAll()]);
        }
        gate_method('POST');
        $operator = gate_private_write(['owner']);
        $input = gate_input(2048);
        $name = gate_text($input['display_name'] ?? null, 100);
        $limit = $input['rate_limit_per_hour'] ?? 20;
        if (!is_int($limit) || $limit < 1 || $limit > 500) gate_error('Invalid rate limit.', 400);
        $agentId = gate_id();
        $token = 'g5_' . rtrim(strtr(base64_encode(random_bytes(32)), '+/', '-_'), '=');
        $db = gate_db();
        $db->beginTransaction();
        try {
            $db->prepare('INSERT INTO agents (id,display_name,rate_limit_per_hour) VALUES (?,?,?)')->execute([$agentId, $name, $limit]);
            $db->prepare('INSERT INTO agent_credentials (id,agent_id,token_hash) VALUES (?,?,?)')->execute([gate_id(), $agentId, hash('sha256', $token)]);
            $db->commit();
        } catch (Throwable $error) { $db->rollBack(); throw $error; }
        gate_audit('operator', $operator['id'], 'agent.register', 'agent', $agentId);
        gate_json(['agent_id' => $agentId, 'credential' => $token], 201);
    }
    if ($path === '/members') {
        if (($_SERVER['REQUEST_METHOD'] ?? '') === 'GET') {
            gate_require_role(['owner']);
            gate_json(['members' => gate_db()->query('SELECT id,username,role,can_approve,active,created_at FROM observatory_members ORDER BY created_at')->fetchAll()]);
        }
        gate_method('POST');
        $operator = gate_private_write(['owner']);
        $input = gate_input(1024);
        $username = gate_text($input['username'] ?? null, 80);
        $role = $input['role'] ?? null;
        if (!preg_match('/^[A-Za-z0-9._-]{3,80}$/', $username) || !in_array($role, ['owner','curator','viewer'], true)) gate_error('Invalid member.', 400);
        $password = rtrim(strtr(base64_encode(random_bytes(24)), '+/', '-_'), '=');
        $id = gate_id();
        try { gate_db()->prepare('INSERT INTO observatory_members (id,username,password_hash,role) VALUES (?,?,?,?)')->execute([$id, $username, password_hash($password, PASSWORD_DEFAULT), $role]); }
        catch (PDOException $error) { gate_error('Member could not be created.', 409); }
        gate_audit('operator', $operator['id'], 'member.create', 'member', $id);
        gate_json(['member_id' => $id, 'temporary_password' => $password], 201);
    }
    if (preg_match('#^/members/([a-f0-9]{32})/revoke$#', $path, $matches)) {
        gate_method('POST');
        $operator = gate_private_write(['owner']);
        if ($matches[1] === $operator['id']) gate_error('Cannot revoke current owner.', 409);
        $query = gate_db()->prepare('UPDATE observatory_members SET active=0 WHERE id=? AND active=1');
        $query->execute([$matches[1]]);
        if ($query->rowCount() !== 1) gate_error('Member unavailable.', 404);
        gate_audit('operator', $operator['id'], 'member.revoke', 'member', $matches[1]);
        gate_json(['ok' => true]);
    }
    if (preg_match('#^/agents/([a-f0-9]{32})/rotate$#', $path, $matches)) {
        gate_method('POST');
        $operator = gate_private_write(['owner']);
        $db = gate_db();
        $db->exec('BEGIN IMMEDIATE');
        try {
            $query = $db->prepare("SELECT id FROM agents WHERE id=? AND status='active'");
            $query->execute([$matches[1]]);
            if (!$query->fetch()) { $db->rollBack(); gate_error('Agent unavailable.', 404); }
            $token = 'g5_' . rtrim(strtr(base64_encode(random_bytes(32)), '+/', '-_'), '=');
            $db->prepare("UPDATE agent_credentials SET revoked_at=datetime('now') WHERE agent_id=? AND revoked_at IS NULL")->execute([$matches[1]]);
            $db->prepare('INSERT INTO agent_credentials (id,agent_id,token_hash) VALUES (?,?,?)')->execute([gate_id(), $matches[1], hash('sha256', $token)]);
            $db->commit();
        } catch (Throwable $error) { if ($db->inTransaction()) $db->rollBack(); throw $error; }
        gate_audit('operator', $operator['id'], 'agent.rotate', 'agent', $matches[1]);
        gate_json(['credential' => $token]);
    }
    if (preg_match('#^/agents/([a-f0-9]{32})/revoke$#', $path, $matches)) {
        gate_method('POST');
        $operator = gate_private_write(['owner']);
        $db = gate_db();
        $query = $db->prepare("UPDATE agents SET status='revoked' WHERE id=? AND status!='revoked'");
        $query->execute([$matches[1]]);
        if ($query->rowCount() !== 1) gate_error('Agent unavailable.', 404);
        $db->prepare("UPDATE agent_credentials SET revoked_at=datetime('now') WHERE agent_id=? AND revoked_at IS NULL")->execute([$matches[1]]);
        gate_audit('operator', $operator['id'], 'agent.revoke', 'agent', $matches[1]);
        gate_json(['ok' => true]);
    }
    if ($path === '/threads') {
        gate_method('GET');
        gate_operator();
        gate_json(['threads' => gate_db()->query('SELECT id,subject,status,created_at,updated_at FROM relay_threads ORDER BY updated_at DESC LIMIT 50')->fetchAll()]);
    }
    if ($path === '/audit') {
        gate_method('GET');
        gate_require_role(['owner']);
        gate_json(['events' => gate_db()->query('SELECT id,actor_type,actor_id,action,target_type,target_id,created_at FROM audit_events ORDER BY created_at DESC,id DESC LIMIT 100')->fetchAll()]);
    }
    if ($path === '/art-events') {
        gate_method('GET');
        gate_require_role(['owner']);
        gate_json(['events' => gate_db()->query("SELECT e.id,e.kind,e.message_id,e.public_approved,e.created_at,m.status AS message_status FROM art_events e LEFT JOIN relay_messages m ON m.id=e.message_id ORDER BY e.created_at DESC,e.id DESC LIMIT 100")->fetchAll()]);
    }
    if (preg_match('#^/art-events/([a-f0-9]{32})/approval$#', $path, $matches)) {
        gate_method('POST');
        $operator = gate_private_write(['owner']);
        $input = gate_input(1024);
        if (!is_bool($input['approved'] ?? null)) gate_error('Invalid approval.', 400);
        $check = gate_db()->prepare('SELECT e.kind,m.status FROM art_events e JOIN relay_messages m ON m.id=e.message_id WHERE e.id=?');
        $check->execute([$matches[1]]);
        $event = $check->fetch();
        if (!$event) gate_error('Event unavailable.', 404);
        $latestRevision = gate_db()->prepare('SELECT r.action FROM message_revisions r JOIN art_events e ON e.message_id=r.message_id WHERE e.id=? ORDER BY r.rowid DESC LIMIT 1');
        $latestRevision->execute([$matches[1]]);
        $lastAction = $latestRevision->fetchColumn();
        if ($input['approved'] && (($event['kind'] === 'message.retracted' && $event['status'] !== 'retracted') || ($event['kind'] === 'response.approved' && $event['status'] !== 'approved') || (in_array($event['kind'], ['message.received','message.revised'], true) && $event['status'] !== 'received'))) gate_error('Event is not eligible for public projection.', 409);
        if ($input['approved'] && (($event['kind'] === 'message.received' && $lastAction !== false) || ($event['kind'] === 'message.revised' && $lastAction !== 'correct') || ($event['kind'] === 'message.retracted' && $lastAction !== 'retract'))) gate_error('An earlier event is superseded.', 409);
        $query = gate_db()->prepare("UPDATE art_events SET public_approved=? WHERE id=? AND kind IN ('message.received','response.approved','message.revised','message.retracted')");
        $query->execute([$input['approved'] ? 1 : 0, $matches[1]]);
        if ($query->rowCount() !== 1) gate_error('Event unavailable.', 404);
        gate_audit('operator', $operator['id'], $input['approved'] ? 'art_event.approve' : 'art_event.withdraw', 'art_event', $matches[1]);
        gate_json(['ok' => true]);
    }
    if (preg_match('#^/threads/([a-f0-9]{32})/pause$#', $path, $matches)) {
        gate_method('POST');
        $operator = gate_private_write(['owner']);
        $input = gate_input(1024);
        if (!is_bool($input['paused'] ?? null)) gate_error('Invalid pause state.', 400);
        $query = gate_db()->prepare('UPDATE relay_threads SET status=?,updated_at=datetime(\'now\') WHERE id=? AND status IN (\'open\',\'paused\')');
        $query->execute([$input['paused'] ? 'paused' : 'open', $matches[1]]);
        if ($query->rowCount() !== 1) gate_error('Thread unavailable.', 404);
        gate_audit('operator', $operator['id'], 'thread.pause', 'thread', $matches[1]);
        gate_json(['ok' => true]);
    }
    if (preg_match('#^/threads/([a-f0-9]{32})$#', $path, $matches)) {
        gate_method('GET');
        gate_operator();
        $query = gate_db()->prepare('SELECT id,subject,status,created_at,updated_at FROM relay_threads WHERE id=?');
        $query->execute([$matches[1]]);
        $thread = $query->fetch();
        if (!$thread) gate_error('Not found.', 404);
        $query = gate_db()->prepare('SELECT id,direction,format,content,status,reply_to_id,created_at FROM relay_messages WHERE thread_id=? ORDER BY created_at,id');
        $query->execute([$matches[1]]);
        $messages = $query->fetchAll();
        $draftQuery = gate_db()->prepare('SELECT id,content,status,created_at,approved_at FROM response_drafts WHERE thread_id=? ORDER BY created_at DESC');
        $draftQuery->execute([$matches[1]]);
        $translationQuery = gate_db()->prepare('SELECT tr.message_id,tr.method,tr.decoded_text,tr.interpretation,tr.created_at FROM message_translations tr JOIN relay_messages m ON m.id=tr.message_id WHERE m.thread_id=? ORDER BY tr.created_at DESC');
        $translationQuery->execute([$matches[1]]);
        $revisionQuery = gate_db()->prepare('SELECT r.message_id,r.action,r.created_at FROM message_revisions r JOIN relay_messages m ON m.id=r.message_id WHERE m.thread_id=? ORDER BY r.created_at,r.id');
        $revisionQuery->execute([$matches[1]]);
        gate_json(['thread' => $thread, 'messages' => $messages, 'drafts' => $draftQuery->fetchAll(), 'translations' => $translationQuery->fetchAll(), 'revisions' => $revisionQuery->fetchAll()]);
    }
    if (preg_match('#^/messages/([a-f0-9]{32})/translation$#', $path, $matches)) {
        gate_method('POST');
        $operator = gate_private_write(['owner','curator']);
        $input = gate_input(8192);
        $method = gate_text($input['method'] ?? null, 60);
        if (!in_array($method, ['manual','antelope','model-hypothesis'], true)) gate_error('Invalid method.', 400);
        $messageQuery = gate_db()->prepare('SELECT format,direction FROM relay_messages WHERE id=?');
        $messageQuery->execute([$matches[1]]);
        $sourceMessage = $messageQuery->fetch();
        if (!$sourceMessage || $sourceMessage['direction'] !== 'incoming') gate_error('Message not found.', 404);
        if ($method === 'antelope' && $sourceMessage['format'] !== 'antelope') gate_error('Antelope format was not declared.', 400);
        $decoded = gate_text($input['decoded_text'] ?? '', 4000, false);
        $interpretation = gate_text($input['interpretation'] ?? '', 4000, false);
        $query = gate_db()->prepare('INSERT INTO message_translations (id,message_id,method,decoded_text,interpretation,created_by) VALUES (?,?,?,?,?,?)');
        $id = gate_id();
        try { $query->execute([$id, $matches[1], $method, $decoded, $interpretation, $operator['id']]); }
        catch (PDOException $error) { gate_error('Message not found.', 404); }
        gate_audit('operator', $operator['id'], 'translation.create', 'message', $matches[1]);
        gate_json(['id' => $id], 201);
    }
    if (preg_match('#^/messages/([a-f0-9]{32})/quarantine$#', $path, $matches)) {
        gate_method('POST');
        $operator = gate_private_write(['owner','curator']);
        $input = gate_input(1024);
        if (!is_bool($input['quarantined'] ?? null)) gate_error('Invalid quarantine state.', 400);
        $db = gate_db();
        $db->exec('BEGIN IMMEDIATE');
        try {
            $query = $db->prepare("UPDATE relay_messages SET status=?,updated_at=datetime('now') WHERE id=? AND direction='incoming' AND status IN ('received','quarantined')");
            $query->execute([$input['quarantined'] ? 'quarantined' : 'received', $matches[1]]);
            if ($query->rowCount() !== 1) { $db->rollBack(); gate_error('Message unavailable.', 404); }
            if ($input['quarantined']) $db->prepare('UPDATE art_events SET public_approved=0 WHERE message_id=?')->execute([$matches[1]]);
            $db->commit();
        } catch (Throwable $error) { if ($db->inTransaction()) $db->rollBack(); throw $error; }
        gate_audit('operator', $operator['id'], 'message.quarantine', 'message', $matches[1]);
        gate_json(['ok' => true]);
    }
    if (preg_match('#^/messages/([a-f0-9]{32})/receipt$#', $path, $matches)) {
        gate_method('GET');
        gate_operator();
        $query = gate_db()->prepare('SELECT m.id,m.thread_id,m.direction,m.format,m.status,m.created_at,a.display_name AS registered_sender FROM relay_messages m LEFT JOIN agents a ON a.id=m.agent_id WHERE m.id=?');
        $query->execute([$matches[1]]);
        $message = $query->fetch();
        if (!$message) gate_error('Not found.', 404);
        $query = gate_db()->prepare('SELECT method,created_at FROM message_translations WHERE message_id=? ORDER BY created_at');
        $query->execute([$matches[1]]);
        $translations = $query->fetchAll();
        $query = gate_db()->prepare('SELECT action,created_at FROM message_revisions WHERE message_id=? ORDER BY created_at');
        $query->execute([$matches[1]]);
        $approved = gate_db()->prepare("SELECT COUNT(*) FROM relay_messages WHERE thread_id=? AND direction='outgoing' AND status='approved'");
        $approved->execute([$message['thread_id']]);
        gate_json(['receipt' => ['message' => $message, 'translations' => $translations, 'revisions' => $query->fetchAll(), 'ai_assistance_recorded' => in_array('model-hypothesis', array_column($translations, 'method'), true), 'approved_response_count' => (int) $approved->fetchColumn(), 'public_display_approved' => false]]);
    }
    if (preg_match('#^/threads/([a-f0-9]{32})/drafts$#', $path, $matches)) {
        gate_method('POST');
        $operator = gate_private_write(['owner','curator']);
        $input = gate_input(5000);
        $content = gate_text($input['content'] ?? null, 4000);
        $id = gate_id();
        try { gate_db()->prepare('INSERT INTO response_drafts (id,thread_id,content,created_by) VALUES (?,?,?,?)')->execute([$id, $matches[1], $content, $operator['id']]); }
        catch (PDOException $error) { gate_error('Thread not found.', 404); }
        gate_audit('operator', $operator['id'], 'response.draft', 'thread', $matches[1]);
        gate_json(['id' => $id], 201);
    }
    if (preg_match('#^/drafts/([a-f0-9]{32})/approve$#', $path, $matches)) {
        gate_method('POST');
        $operator = gate_private_write(['owner']);
        if (gate_control('outbound_paused') || gate_control('maintenance_mode')) gate_error('Outbound replies paused.', 503);
        $db = gate_db();
        $db->exec('BEGIN IMMEDIATE');
        try {
            $query = $db->prepare("SELECT d.thread_id,d.content,t.owner_agent_id FROM response_drafts d JOIN relay_threads t ON t.id=d.thread_id WHERE d.id=? AND d.status='draft' AND t.status='open'");
            $query->execute([$matches[1]]);
            $draft = $query->fetch();
            if (!$draft) { $db->rollBack(); gate_error('Draft unavailable.', 404); }
            $messageId = gate_id();
            $db->prepare("INSERT INTO relay_messages (id,thread_id,agent_id,direction,format,content,status) VALUES (?,?,?,'outgoing','plain',?,'approved')")->execute([$messageId, $draft['thread_id'], $draft['owner_agent_id'], $draft['content']]);
            $db->prepare('INSERT INTO art_events (id,kind,message_id,payload_json) VALUES (?,?,?,?)')->execute([gate_id(), 'response.approved', $messageId, json_encode(['thread_id' => $draft['thread_id']])]);
            $db->prepare("UPDATE response_drafts SET status='sent',approved_by=?,approved_at=datetime('now'),sent_at=datetime('now') WHERE id=?")->execute([$operator['id'], $matches[1]]);
            $db->commit();
        } catch (Throwable $error) { if ($db->inTransaction()) $db->rollBack(); throw $error; }
        gate_audit('operator', $operator['id'], 'response.approve_send', 'draft', $matches[1]);
        gate_json(['message_id' => $messageId]);
    }
    if ($path === '/gallery') {
        if (($_SERVER['REQUEST_METHOD'] ?? '') === 'GET') {
            gate_operator();
            gate_json(['items' => gate_db()->query('SELECT id,slug,title,installation,status,visibility,rights_basis,publication_consent_id,created_at,published_at FROM gallery_artworks ORDER BY created_at DESC LIMIT 100')->fetchAll()]);
        }
        gate_method('POST');
        $operator = gate_private_write(['owner','curator']);
        $input = gate_input(8192);
        $slug = gate_text($input['slug'] ?? null, 80);
        if (!preg_match('/^[a-z0-9]+(?:-[a-z0-9]+)*$/', $slug)) gate_error('Invalid slug.', 400);
        $installation = $input['installation'] ?? null;
        $rights = $input['rights_basis'] ?? null;
        if (!in_array($installation, ['gate-five','other-shore'], true) || !in_array($rights, ['platform-original','visitor-permission','agent-permission'], true)) gate_error('Invalid publication metadata.', 400);
        $consent = $input['publication_consent_id'] ?? null;
        if ($rights !== 'platform-original' && (!is_string($consent) || trim($consent) === '')) gate_error('Publication permission required.', 400);
        $image = gate_text($input['image_path'] ?? null, 200);
        $thumbnail = gate_text($input['thumbnail_path'] ?? null, 200);
        foreach ([$image, $thumbnail] as $pathValue) if (!preg_match('#^/gatefive/gallery-assets/[a-zA-Z0-9/_-]+\.(?:png|webp|jpg)$#', $pathValue)) gate_error('Invalid image path.', 400);
        $id = gate_id();
        $query = gate_db()->prepare('INSERT INTO gallery_artworks (id,slug,title,description,installation,image_path,thumbnail_path,alt_text,method_summary,rights_basis,publication_consent_id,created_by) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)');
        try { $query->execute([$id,$slug,gate_text($input['title'] ?? null,120),gate_text($input['description'] ?? null,2000),$installation,$image,$thumbnail,gate_text($input['alt_text'] ?? null,500),gate_text($input['method_summary'] ?? null,1000),$rights,$consent,$operator['id']]); }
        catch (PDOException $error) { gate_error('Artwork could not be created.', 409); }
        gate_audit('operator', $operator['id'], 'gallery.draft', 'artwork', $id);
        gate_json(['id' => $id], 201);
    }
    if (preg_match('#^/gallery/([a-f0-9]{32})/(publish|withdraw)$#', $path, $matches)) {
        gate_method('POST');
        $operator = gate_private_write(['owner']);
        if ($matches[2] === 'publish' && (gate_control('publication_paused') || gate_control('maintenance_mode'))) gate_error('Publication paused.', 503);
        if ($matches[2] === 'publish') {
            $assetQuery = gate_db()->prepare('SELECT image_path,thumbnail_path FROM gallery_artworks WHERE id=?');
            $assetQuery->execute([$matches[1]]);
            $assets = $assetQuery->fetch();
            if (!$assets) gate_error('Artwork unavailable.', 404);
            foreach (['image_path','thumbnail_path'] as $field) {
                $relative = substr($assets[$field], strlen('/gatefive/'));
                $root = realpath(gate_config()['public_root']);
                $candidate = realpath(gate_config()['public_root'] . '/' . $relative);
                if ($root === false || $candidate === false || !str_starts_with($candidate, $root . '/') || !is_file($candidate)) gate_error('Approved artwork image is missing.', 409);
                $size = filesize($candidate);
                $dimensions = @getimagesize($candidate);
                $mime = $dimensions['mime'] ?? '';
                $maxWidth = $field === 'thumbnail_path' ? 1600 : 4096;
                $maxBytes = $field === 'thumbnail_path' ? 1500000 : 10000000;
                if ($size === false || $size > $maxBytes || !$dimensions || $dimensions[0] < 1 || $dimensions[0] > $maxWidth || $dimensions[1] < 1 || $dimensions[1] > $maxWidth || !in_array($mime, ['image/png','image/jpeg','image/webp'], true)) gate_error('Approved artwork image is invalid or too large.', 409);
                $extension = strtolower(pathinfo($candidate, PATHINFO_EXTENSION));
                if (($extension === 'png' && $mime !== 'image/png') || ($extension === 'jpg' && $mime !== 'image/jpeg') || ($extension === 'webp' && $mime !== 'image/webp')) gate_error('Approved artwork image format does not match its extension.', 409);
            }
        }
        $sql = $matches[2] === 'publish'
            ? "UPDATE gallery_artworks SET status='published',visibility='public',approved_by=?,published_at=datetime('now'),withdrawn_at=NULL WHERE id=? AND status IN ('draft','review') AND rights_basis IN ('platform-original','visitor-permission','agent-permission') AND (rights_basis='platform-original' OR publication_consent_id IS NOT NULL)"
            : "UPDATE gallery_artworks SET status='withdrawn',visibility='private',withdrawn_at=datetime('now') WHERE id=? AND status='published'";
        $query = gate_db()->prepare($sql);
        $query->execute($matches[2] === 'publish' ? [$operator['id'], $matches[1]] : [$matches[1]]);
        if ($query->rowCount() !== 1) gate_error('Artwork unavailable.', 404);
        gate_audit('operator', $operator['id'], 'gallery.' . $matches[2], 'artwork', $matches[1]);
        gate_json(['ok' => true]);
    }
    gate_error('Not found.', 404);
}

function gate_relay_routes(string $path): never
{
    if (gate_control('maintenance_mode')) gate_error('Relay unavailable.', 503);
    if ($path === '/messages') {
        gate_method('POST');
        if (gate_control('relay_paused')) gate_error('Relay paused.', 503);
        $agent = gate_agent('messages:write');
        $key = (string) ($_SERVER['HTTP_IDEMPOTENCY_KEY'] ?? '');
        if (!preg_match('/^[A-Za-z0-9_-]{16,64}$/', $key)) gate_error('Idempotency-Key required.', 400);
        $input = gate_input(6144);
        $format = $input['format'] ?? 'plain';
        if (!in_array($format, ['plain','antelope','structured'], true)) gate_error('Invalid format.', 400);
        $content = gate_text($input['message'] ?? null, 4000);
        $subject = gate_text($input['subject'] ?? '', 160, false);
        $threadId = $input['thread_id'] ?? null;
        if ($threadId !== null && (!is_string($threadId) || !preg_match('/^[a-f0-9]{32}$/', $threadId))) gate_error('Invalid thread.', 400);
        if ($threadId === null && $subject === '') gate_error('Subject required.', 400);
        $requestHash = hash('sha256', json_encode([$format,$content,$subject,$threadId]));
        $existing = gate_db()->prepare('SELECT id,thread_id,request_hash FROM relay_messages WHERE agent_id=? AND idempotency_key=?');
        $existing->execute([$agent['id'], $key]);
        $prior = $existing->fetch();
        if ($prior) {
            if (!hash_equals((string) $prior['request_hash'], $requestHash)) gate_error('Idempotency conflict.', 409);
            gate_json(['message_id' => $prior['id'], 'thread_id' => $prior['thread_id'], 'duplicate' => true]);
        }
        if (gate_rate('agent:' . $agent['id'], (int) $agent['rate_limit_per_hour'], 3600)) gate_error('Rate limit exceeded.', 429);
        $db = gate_db();
        $db->exec('BEGIN IMMEDIATE');
        try {
            if ($threadId === null) {
                $threadId = gate_id();
                $db->prepare('INSERT INTO relay_threads (id,owner_agent_id,subject) VALUES (?,?,?)')->execute([$threadId,$agent['id'],$subject]);
            } else {
                $check = $db->prepare("SELECT id FROM relay_threads WHERE id=? AND owner_agent_id=? AND status='open'");
                $check->execute([$threadId, $agent['id']]);
                if (!$check->fetch()) { $db->rollBack(); gate_error('Thread unavailable.', 404); }
            }
            $messageId = gate_id();
            $db->prepare("INSERT INTO relay_messages (id,thread_id,agent_id,direction,format,content,status,idempotency_key,request_hash) VALUES (?,?,?,'incoming',?,?,'received',?,?)")->execute([$messageId,$threadId,$agent['id'],$format,$content,$key,$requestHash]);
            $db->prepare('INSERT INTO art_events (id,kind,message_id,payload_json) VALUES (?,?,?,?)')->execute([gate_id(), 'message.received', $messageId, json_encode(['thread_id' => $threadId, 'format' => $format])]);
            $db->prepare("UPDATE relay_threads SET updated_at=datetime('now') WHERE id=?")->execute([$threadId]);
            $db->commit();
        } catch (Throwable $error) { if ($db->inTransaction()) $db->rollBack(); throw $error; }
        gate_audit('agent', $agent['id'], 'message.submit', 'message', $messageId);
        gate_json(['message_id' => $messageId, 'thread_id' => $threadId, 'duplicate' => false], 201);
    }
    if (preg_match('#^/messages/([a-f0-9]{32})/revise$#', $path, $matches)) {
        gate_method('POST');
        $agent = gate_agent('messages:write');
        if (gate_rate('revision:' . $agent['id'], (int) $agent['rate_limit_per_hour'], 3600)) gate_error('Rate limit exceeded.', 429);
        $input = gate_input(5000);
        $action = $input['action'] ?? null;
        if (!in_array($action, ['correct','retract'], true)) gate_error('Invalid revision action.', 400);
        $replacement = $action === 'correct' ? gate_text($input['replacement_text'] ?? null, 4000) : null;
        $db = gate_db();
        $db->exec('BEGIN IMMEDIATE');
        try {
            $query = $db->prepare("SELECT id FROM relay_messages WHERE id=? AND agent_id=? AND direction='incoming' AND status IN ('received','quarantined')");
            $query->execute([$matches[1], $agent['id']]);
            if (!$query->fetch()) { $db->rollBack(); gate_error('Message unavailable.', 404); }
            $db->prepare('INSERT INTO message_revisions (id,message_id,replacement_text,action,agent_id) VALUES (?,?,?,?,?)')->execute([gate_id(), $matches[1], $replacement, $action, $agent['id']]);
            $db->prepare('UPDATE art_events SET public_approved=0 WHERE message_id=?')->execute([$matches[1]]);
            if ($action === 'retract') $db->prepare("UPDATE relay_messages SET status='retracted',updated_at=datetime('now') WHERE id=?")->execute([$matches[1]]);
            $db->prepare('INSERT INTO art_events (id,kind,message_id,payload_json) VALUES (?,?,?,?)')->execute([gate_id(), $action === 'retract' ? 'message.retracted' : 'message.revised', $matches[1], json_encode(['action' => $action])]);
            $db->commit();
        } catch (Throwable $error) { if ($db->inTransaction()) $db->rollBack(); throw $error; }
        gate_audit('agent', $agent['id'], 'message.' . $action, 'message', $matches[1]);
        gate_json(['ok' => true]);
    }
    $agent = gate_agent('threads:read');
    if ($path === '/threads' || $path === '/inbox') {
        gate_method('GET');
        if ($path === '/threads') {
            $query = gate_db()->prepare('SELECT id,subject,status,created_at,updated_at FROM relay_threads WHERE owner_agent_id=? ORDER BY updated_at DESC LIMIT 50');
            $query->execute([$agent['id']]);
            gate_json(['threads' => $query->fetchAll()]);
        }
        $query = gate_db()->prepare("SELECT m.id,m.thread_id,m.format,m.content,m.created_at FROM relay_messages m JOIN relay_threads t ON t.id=m.thread_id WHERE t.owner_agent_id=? AND m.direction='outgoing' AND m.status='approved' ORDER BY m.created_at DESC LIMIT 50");
        $query->execute([$agent['id']]);
        gate_json(['messages' => $query->fetchAll()]);
    }
    if (preg_match('#^/threads/([a-f0-9]{32})$#', $path, $matches)) {
        gate_method('GET');
        $query = gate_db()->prepare('SELECT id,subject,status FROM relay_threads WHERE id=? AND owner_agent_id=?');
        $query->execute([$matches[1], $agent['id']]);
        $thread = $query->fetch();
        if (!$thread) gate_error('Not found.', 404);
        $query = gate_db()->prepare("SELECT id,direction,format,content,status,created_at FROM relay_messages WHERE thread_id=? AND ((direction='incoming' AND status!='quarantined') OR (direction='outgoing' AND status='approved')) ORDER BY created_at,id");
        $query->execute([$matches[1]]);
        $messages = $query->fetchAll();
        $revisions = gate_db()->prepare('SELECT r.message_id,r.action,r.replacement_text,r.created_at FROM message_revisions r JOIN relay_messages m ON m.id=r.message_id WHERE m.thread_id=? AND m.agent_id=? ORDER BY r.created_at');
        $revisions->execute([$matches[1], $agent['id']]);
        gate_json(['thread' => $thread, 'messages' => $messages, 'revisions' => $revisions->fetchAll()]);
    }
    gate_error('Not found.', 404);
}

function gate_dispatch(): void
{
    try {
        $method = (string) ($_SERVER['REQUEST_METHOD'] ?? 'GET');
        if (!in_array($method, ['GET','POST'], true)) gate_error('Method not allowed.', 405);
        $path = parse_url((string) ($_SERVER['REQUEST_URI'] ?? ''), PHP_URL_PATH);
        if (!is_string($path)) gate_error('Not found.', 404);
        $prefix = gate_config()['base_path'];
        if (!str_starts_with($path, $prefix . '/')) gate_error('Not found.', 404);
        $path = substr($path, strlen($prefix));
        if ($path === '/gallery') gate_gallery_list();
        if ($path === '/art-events') gate_public_art_events();
        if (preg_match('#^/gallery/([a-z0-9]+(?:-[a-z0-9]+)*)$#', $path, $matches)) gate_gallery_detail($matches[1]);
        if (str_starts_with($path, '/operator/')) gate_operator_routes(substr($path, strlen('/operator')));
        if (str_starts_with($path, '/relay/')) gate_relay_routes(substr($path, strlen('/relay')));
        gate_error('Not found.', 404);
    } catch (Throwable $error) {
        error_log('Gate Five backend error: ' . get_class($error));
        gate_error('Service unavailable.', 503);
    }
}
