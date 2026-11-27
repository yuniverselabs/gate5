<?php
declare(strict_types=1);

require dirname(__DIR__) . DIRECTORY_SEPARATOR . 'api' . DIRECTORY_SEPARATOR . 'security' . DIRECTORY_SEPARATOR . '_bootstrap.php';

header('Cache-Control: no-store, max-age=0');
header('Pragma: no-cache');
header('X-Robots-Tag: noindex, nofollow, noarchive');
header('X-Frame-Options: DENY');
header('Referrer-Policy: no-referrer');
header('Content-Security-Policy: default-src \'none\'; style-src \'unsafe-inline\'; form-action \'self\'; base-uri \'none\'; frame-ancestors \'none\'');

$config = astrophysis_security_config(true);
$passwordHash = is_string($config['adminPasswordHash'] ?? null) ? $config['adminPasswordHash'] : '';
$passwordInfo = password_get_info($passwordHash);
if ($passwordHash === '' || ($passwordInfo['algoName'] ?? 'unknown') === 'unknown') {
    http_response_code(503);
    exit('Security console password is not configured.');
}

$sessionName = preg_replace('/[^A-Za-z0-9_-]/', '', (string) ($config['sessionName'] ?? 'astrophysis_ops')) ?: 'astrophysis_ops';
session_name($sessionName);
$secureRequest = (!empty($_SERVER['HTTPS']) && strtolower((string) $_SERVER['HTTPS']) !== 'off')
    || (int) ($_SERVER['SERVER_PORT'] ?? 0) === 443;
session_set_cookie_params([
    'lifetime' => 0,
    'path' => '/observatory-ops-4e91c7/',
    'secure' => $secureRequest,
    'httponly' => true,
    'samesite' => 'Strict',
]);
session_start();

function ops_escape($value): string
{
    return htmlspecialchars((string) $value, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
}

function ops_same_origin(array $config): bool
{
    return astrophysis_same_site_origin($config);
}

$now = time();
$authenticated = ($_SESSION['authenticated'] ?? false) === true;
$lastActivity = (int) ($_SESSION['lastActivity'] ?? 0);
$loginTime = (int) ($_SESSION['loginTime'] ?? 0);
if ($authenticated && (($now - $lastActivity) > 1800 || ($now - $loginTime) > 28800)) {
    $_SESSION = [];
    session_destroy();
    $authenticated = false;
}

$notice = '';
$error = '';
$action = (string) ($_POST['action'] ?? '');

if (($_SERVER['REQUEST_METHOD'] ?? '') === 'POST' && !ops_same_origin($config)) {
    http_response_code(403);
    exit('Request rejected.');
}

if ($action === 'login' && !$authenticated) {
    $ip = astrophysis_remote_ip();
    if (astrophysis_rate_limited('ops-login', $ip, 5, 900)) {
        $error = 'Too many login attempts. Wait 15 minutes and try again.';
        http_response_code(429);
    } else {
        $password = is_string($_POST['password'] ?? null) ? $_POST['password'] : '';
        if (strlen($password) <= 256 && password_verify($password, $passwordHash)) {
            session_regenerate_id(true);
            $_SESSION['authenticated'] = true;
            $_SESSION['loginTime'] = $now;
            $_SESSION['lastActivity'] = $now;
            $_SESSION['csrf'] = bin2hex(random_bytes(32));
            header('Location: /observatory-ops-4e91c7/');
            exit;
        }
        astrophysis_record_event('failed_admin_login', '/observatory-ops-4e91c7/', $config);
        $error = 'That password was not accepted.';
    }
}

if ($authenticated) {
    $_SESSION['lastActivity'] = $now;
    $csrf = (string) ($_SESSION['csrf'] ?? '');

    if (in_array($action, ['logout', 'block', 'unblock'], true)) {
        $submittedToken = is_string($_POST['csrf'] ?? null) ? $_POST['csrf'] : '';
        if ($csrf === '' || !hash_equals($csrf, $submittedToken)) {
            http_response_code(403);
            exit('Your console session expired. Refresh the dashboard and try again.');
        }

        if ($action === 'logout') {
            $_SESSION = [];
            if (ini_get('session.use_cookies')) {
                $params = session_get_cookie_params();
                setcookie(session_name(), '', time() - 42000, $params['path'], '', true, true);
            }
            session_destroy();
            header('Location: /observatory-ops-4e91c7/');
            exit;
        }

        $targetIp = is_string($_POST['ip'] ?? null) ? trim($_POST['ip']) : '';
        if (filter_var($targetIp, FILTER_VALIDATE_IP) === false) {
            $error = 'That IP address is invalid.';
        } elseif ($action === 'block' && $targetIp === astrophysis_remote_ip()) {
            $error = 'You cannot block the IP address currently using the console.';
        } elseif (astrophysis_set_block($targetIp, $action === 'block')) {
            $notice = $action === 'block' ? "Blocked {$targetIp}." : "Unblocked {$targetIp}.";
            astrophysis_record_event('admin_' . $action, '/observatory-ops-4e91c7/', $config, $targetIp);
        } else {
            $error = 'The block list could not be updated. Check directory permissions.';
        }
    }
}

if (!$authenticated):
?>
<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Observatory access</title>
  <style>
    :root{color-scheme:dark;font-family:Inter,ui-sans-serif,system-ui,sans-serif;background:#020b15;color:#f4f8ff}*{box-sizing:border-box}body{min-height:100vh;margin:0;display:grid;place-items:center;background:radial-gradient(circle at 70% 20%,#102c52 0,#041225 34%,#02070d 72%);padding:24px}.panel{width:min(430px,100%);padding:34px;border:1px solid #25496d;border-radius:20px;background:rgba(4,18,36,.94);box-shadow:0 25px 80px #0009}.orbit{width:52px;height:52px;border:1px solid #9dccff;border-radius:50%;position:relative;margin-bottom:26px}.orbit:after{content:"";position:absolute;width:12px;height:12px;border-radius:50%;background:#57a8ff;right:-3px;top:8px;box-shadow:0 0 20px #57a8ff}small{letter-spacing:.24em;color:#88afd6}h1{font:400 34px/1.05 Georgia,serif;margin:12px 0}p{color:#aac4df;line-height:1.55}label{display:block;margin:24px 0 8px;font-size:14px}input{width:100%;padding:14px 15px;border-radius:10px;border:1px solid #31577c;background:#07192c;color:white;font:inherit}button{width:100%;margin-top:16px;padding:14px;border:0;border-radius:999px;background:linear-gradient(135deg,#1f7ef4,#5aabff);color:white;font-weight:700;cursor:pointer}.error{color:#ff9b9b}
  </style>
</head>
<body>
  <main class="panel">
    <div class="orbit" aria-hidden="true"></div>
    <small>ASTROPHYSIS · SCAN</small>
    <h1>Observatory</h1>
    <?php if ($error !== ''): ?><p class="error" role="alert"><?= ops_escape($error) ?></p><?php endif; ?>
    <form method="post" autocomplete="off">
      <input type="hidden" name="action" value="login">
      <label for="password">Password</label>
      <input id="password" name="password" type="password" required autofocus maxlength="256" autocomplete="current-password">
      <button type="submit">Enter observatory</button>
    </form>
  </main>
</body>
</html>
<?php
exit;
endif;

require __DIR__ . '/_pagination.php';

$retentionDays = max(1, min(90, (int) ($config['retentionDays'] ?? 30)));
astrophysis_prune_records('visits', $retentionDays);
astrophysis_prune_records('events', $retentionDays);
$visits = astrophysis_read_records('visits', $retentionDays, 2500);
$events = astrophysis_read_records('events', $retentionDays, 1000);
$visits = array_reverse($visits);
$events = array_reverse($events);
$uniqueIps = [];
$countries = [];
$devices = [];
$todayCount = 0;
$todayStart = strtotime('today UTC');
foreach ($visits as $visit) {
    $uniqueIps[(string) ($visit['ip'] ?? 'unknown')] = true;
    $country = (string) ($visit['country'] ?? 'Unknown');
    $device = (string) ($visit['device'] ?? 'Unknown');
    $countries[$country] = ($countries[$country] ?? 0) + 1;
    $devices[$device] = ($devices[$device] ?? 0) + 1;
    if ((int) ($visit['epoch'] ?? 0) >= $todayStart) $todayCount++;
}
arsort($countries);
arsort($devices);

$flagged = [];
foreach ($events as $event) {
    if (($event['kind'] ?? '') !== 'suspicious_404') continue;
    $eventIp = (string) ($event['ip'] ?? 'unknown');
    if (!isset($flagged[$eventIp])) $flagged[$eventIp] = ['count' => 0, 'last' => '', 'path' => ''];
    $flagged[$eventIp]['count']++;
    if ($flagged[$eventIp]['last'] === '') {
        $flagged[$eventIp]['last'] = (string) ($event['ts'] ?? '');
        $flagged[$eventIp]['path'] = (string) ($event['path'] ?? '');
    }
}
uasort($flagged, static function ($a, $b): int { return $b['count'] <=> $a['count']; });
$blockedIps = astrophysis_blocked_ips();
$flaggedPage = ops_page($flagged, 'flagged_page', $_GET);
$blockedPage = ops_page($blockedIps, 'blocked_page', $_GET);
$visitorsPage = ops_page($visits, 'visitors_page', $_GET);
$eventsPage = ops_page($events, 'events_page', $_GET);

$aggregate = [];
$directory = astrophysis_security_directory();
if ($directory !== null && is_file($directory . DIRECTORY_SEPARATOR . 'aggregate.json')) {
    $decoded = json_decode((string) file_get_contents($directory . DIRECTORY_SEPARATOR . 'aggregate.json'), true);
    if (is_array($decoded)) $aggregate = $decoded;
}
?>
<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Astrophysis Observatory</title>
  <style>
    .pagination{display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin-top:14px}.pagination>.muted{margin-right:auto}.pagination a,.pagination .current{display:inline-flex;align-items:center;justify-content:center;min-height:44px;min-width:44px;padding:8px 12px;border:1px solid var(--line);border-radius:8px;color:#c7e3ff;text-decoration:none}.pagination .current{background:#173a58}.pagination a:focus-visible{outline:2px solid #9dccff;outline-offset:3px}section[id]{scroll-margin-top:20px}
    :root{color-scheme:dark;font-family:Inter,ui-sans-serif,system-ui,sans-serif;background:#020b15;color:#f4f8ff;--line:#1d3c5b;--muted:#8faecb;--blue:#5caaff;--red:#ff7878;--green:#5fe0a3}*{box-sizing:border-box}body{margin:0;background:radial-gradient(circle at 80% 0,#0b2a50 0,#03111f 27%,#02070d 65%);min-height:100vh}.shell{width:min(1240px,calc(100% - 32px));margin:auto;padding:34px 0 80px}header{display:flex;align-items:flex-start;justify-content:space-between;gap:20px;margin-bottom:30px}.eyebrow{letter-spacing:.24em;color:#8fb9e3;font-size:12px}h1,h2{font-family:Georgia,serif;font-weight:400}h1{font-size:clamp(34px,5vw,58px);margin:9px 0}.muted{color:var(--muted)}button{border:1px solid #315c85;background:#0a2036;color:#eaf5ff;padding:9px 14px;border-radius:999px;cursor:pointer}button.danger{border-color:#88444d;color:#ffb1b1}.grid{display:grid;grid-template-columns:repeat(4,1fr);gap:12px}.card,.table-wrap{border:1px solid var(--line);border-radius:14px;background:#051524e8}.card{padding:20px}.card b{font:400 32px/1 Georgia,serif;display:block;margin-top:7px}.card small{color:var(--muted)}section{margin-top:32px}h2{font-size:29px;margin:0 0 7px}.split{display:grid;grid-template-columns:1fr 1fr;gap:16px}.table-wrap{overflow:auto;margin-top:14px}table{border-collapse:collapse;width:100%;min-width:720px}th,td{text-align:left;padding:12px 14px;border-bottom:1px solid #122d45;font-size:13px;vertical-align:middle}th{color:#87a9c8;font-weight:600;letter-spacing:.08em}tr:last-child td{border-bottom:0}.badge{display:inline-flex;padding:4px 8px;border-radius:999px;background:#173a58;color:#acd5ff;font-size:11px}.badge.flag{background:#552b31;color:#ffb2b2}.badge.block{background:#4d272d;color:#ffb2b2}.inline{display:inline}.notice,.error{padding:12px 15px;border-radius:10px}.notice{background:#123b2d;color:#91f2c1}.error{background:#4b272d;color:#ffb2b2}.bars{display:grid;gap:9px;margin-top:16px}.bar{display:grid;grid-template-columns:90px 1fr 48px;gap:9px;align-items:center;font-size:13px}.track{height:7px;background:#10283d;border-radius:8px;overflow:hidden}.fill{height:100%;background:linear-gradient(90deg,#2b80e9,#67b8ff)}code{color:#a8d2ff}@media(max-width:850px){.grid{grid-template-columns:1fr 1fr}.split{grid-template-columns:1fr}header{display:block}header form{margin-top:14px}}@media(max-width:480px){.grid{grid-template-columns:1fr}.shell{width:min(100% - 20px,1240px)}}
  </style>
</head>
<body>
<main class="shell">
  <header>
    <div><span class="eyebrow">PRIVATE OPERATIONS</span><h1>Astrophysis Observatory</h1><div class="muted">Last <?= $retentionDays ?> days · refreshed <?= ops_escape(gmdate('M j, Y · H:i')) ?> UTC</div></div>
    <form method="post"><input type="hidden" name="action" value="logout"><input type="hidden" name="csrf" value="<?= ops_escape($csrf) ?>"><button type="submit">Sign out</button></form>
  </header>

  <?php if ($notice !== ''): ?><p class="notice" role="status"><?= ops_escape($notice) ?></p><?php endif; ?>
  <?php if ($error !== ''): ?><p class="error" role="alert"><?= ops_escape($error) ?></p><?php endif; ?>

  <div class="grid">
    <article class="card"><small>ALL-TIME PAGE VIEWS</small><b><?= number_format((int) ($aggregate['totalViews'] ?? 0)) ?></b></article>
    <article class="card"><small><?= $retentionDays ?>-DAY VIEWS</small><b><?= number_format(count($visits)) ?></b></article>
    <article class="card"><small>UNIQUE IPs</small><b><?= number_format(count($uniqueIps)) ?></b></article>
    <article class="card"><small>TODAY</small><b><?= number_format($todayCount) ?></b></article>
  </div>

  <section class="split">
    <article class="card"><h2>Countries</h2><div class="bars">
      <?php $maxCountry = max(1, (int) reset($countries)); foreach (array_slice($countries, 0, 10, true) as $country => $count): ?>
        <div class="bar"><span><?= ops_escape($country) ?></span><div class="track"><div class="fill" style="width:<?= round(($count / $maxCountry) * 100, 1) ?>%"></div></div><b><?= number_format($count) ?></b></div>
      <?php endforeach; if (!$countries): ?><span class="muted">No visits recorded yet.</span><?php endif; ?>
    </div></article>
    <article class="card"><h2>Devices</h2><div class="bars">
      <?php $maxDevice = max(1, (int) reset($devices)); foreach ($devices as $device => $count): ?>
        <div class="bar"><span><?= ops_escape($device) ?></span><div class="track"><div class="fill" style="width:<?= round(($count / $maxDevice) * 100, 1) ?>%"></div></div><b><?= number_format($count) ?></b></div>
      <?php endforeach; if (!$devices): ?><span class="muted">No visits recorded yet.</span><?php endif; ?>
    </div></article>
  </section>

  <section id="flagged">
    <h2>Flagged activity</h2><p class="muted">Common exploit paths are flagged automatically. Blocking remains manual to reduce false positives.</p>
    <div class="table-wrap"><table><thead><tr><th>IP</th><th>Attempts</th><th>Latest path</th><th>Latest</th><th>Action</th></tr></thead><tbody>
    <?php foreach ($flaggedPage['items'] as $ip => $flag): ?>
      <tr><td><code><?= ops_escape($ip) ?></code></td><td><span class="badge flag"><?= number_format($flag['count']) ?> flagged</span></td><td><?= ops_escape($flag['path']) ?></td><td><?= ops_escape($flag['last']) ?></td><td>
        <?php if (in_array($ip, $blockedIps, true)): ?><span class="badge block">Blocked</span>
        <?php else: ?><form class="inline" method="post"><input type="hidden" name="action" value="block"><input type="hidden" name="csrf" value="<?= ops_escape($csrf) ?>"><input type="hidden" name="ip" value="<?= ops_escape($ip) ?>"><button class="danger" type="submit">Block IP</button></form><?php endif; ?>
      </td></tr>
    <?php endforeach; if (!$flagged): ?><tr><td colspan="5" class="muted">No suspicious paths detected.</td></tr><?php endif; ?>
    </tbody></table></div>
    <?php ops_pagination($flaggedPage, 'flagged_page', 'Flagged activity', 'flagged', $_GET); ?>
  </section>

  <section id="blocked">
    <h2>Blocked IP addresses</h2>
    <div class="table-wrap"><table><thead><tr><th>IP</th><th>Status</th><th>Action</th></tr></thead><tbody>
    <?php foreach ($blockedPage['items'] as $ip): ?><tr><td><code><?= ops_escape($ip) ?></code></td><td><span class="badge block">Site-wide block</span></td><td><form class="inline" method="post"><input type="hidden" name="action" value="unblock"><input type="hidden" name="csrf" value="<?= ops_escape($csrf) ?>"><input type="hidden" name="ip" value="<?= ops_escape($ip) ?>"><button type="submit">Unblock</button></form></td></tr><?php endforeach; ?>
    <?php if (!$blockedIps): ?><tr><td colspan="3" class="muted">No IP addresses are blocked.</td></tr><?php endif; ?>
    </tbody></table></div>
    <?php ops_pagination($blockedPage, 'blocked_page', 'Blocked IP addresses', 'blocked', $_GET); ?>
  </section>

  <section id="visitors">
    <h2>Recent visitors</h2><p class="muted">Raw records expire after <?= $retentionDays ?> days. Showing up to the latest 2,500 retained visits; the all-time total remains aggregated.</p>
    <div class="table-wrap"><table><thead><tr><th>Time (UTC)</th><th>IP</th><th>Country</th><th>Device</th><th>Browser / OS</th><th>Page</th><th>Action</th></tr></thead><tbody>
    <?php foreach ($visitorsPage['items'] as $visit): $visitIp = (string) ($visit['ip'] ?? 'unknown'); ?>
      <tr><td><?= ops_escape($visit['ts'] ?? '') ?></td><td><code><?= ops_escape($visitIp) ?></code></td><td><?= ops_escape($visit['country'] ?? 'Unknown') ?></td><td><?= ops_escape($visit['device'] ?? '') ?></td><td><?= ops_escape(($visit['browser'] ?? '') . ' / ' . ($visit['os'] ?? '')) ?></td><td><?= ops_escape($visit['path'] ?? '/') ?></td><td>
      <?php if (in_array($visitIp, $blockedIps, true)): ?><span class="badge block">Blocked</span>
      <?php elseif ($visitIp !== astrophysis_remote_ip() && filter_var($visitIp, FILTER_VALIDATE_IP) !== false): ?><form class="inline" method="post"><input type="hidden" name="action" value="block"><input type="hidden" name="csrf" value="<?= ops_escape($csrf) ?>"><input type="hidden" name="ip" value="<?= ops_escape($visitIp) ?>"><button class="danger" type="submit">Block</button></form><?php endif; ?>
      </td></tr>
    <?php endforeach; if (!$visits): ?><tr><td colspan="7" class="muted">No visits recorded yet.</td></tr><?php endif; ?>
    </tbody></table></div>
    <?php ops_pagination($visitorsPage, 'visitors_page', 'Recent visitors', 'visitors', $_GET); ?>
  </section>

  <section id="events">
    <h2>Recent security events</h2><p class="muted">Showing up to the latest 1,000 retained events.</p>
    <div class="table-wrap"><table><thead><tr><th>Time (UTC)</th><th>Type</th><th>IP</th><th>Country</th><th>Path</th><th>Detail</th></tr></thead><tbody>
    <?php foreach ($eventsPage['items'] as $event): ?><tr><td><?= ops_escape($event['ts'] ?? '') ?></td><td><span class="badge <?= ($event['kind'] ?? '') === 'suspicious_404' ? 'flag' : '' ?>"><?= ops_escape($event['kind'] ?? '') ?></span></td><td><code><?= ops_escape($event['ip'] ?? '') ?></code></td><td><?= ops_escape($event['country'] ?? 'Unknown') ?></td><td><?= ops_escape($event['path'] ?? '') ?></td><td><?= ops_escape($event['detail'] ?? '') ?></td></tr><?php endforeach; ?>
    <?php if (!$events): ?><tr><td colspan="6" class="muted">No security events recorded yet.</td></tr><?php endif; ?>
    </tbody></table></div>
    <?php ops_pagination($eventsPage, 'events_page', 'Recent security events', 'events', $_GET); ?>
  </section>
</main>
</body>
</html>
