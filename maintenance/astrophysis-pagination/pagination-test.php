<?php
declare(strict_types=1);
require __DIR__ . '/_pagination.php';

function check(bool $condition, string $message): void {
    if (!$condition) throw new RuntimeException($message);
}

$records = array_combine(array_map(static fn($n) => 'fixture-' . $n, range(1, 61)), range(1, 61));
$first = ops_page($records, 'flagged_page', []);
check(count($first['items']) === 25 && array_key_first($first['items']) === 'fixture-1', 'First page preserves associative keys');
$middle = ops_page($records, 'flagged_page', ['flagged_page' => '2']);
check($middle['first'] === 26 && $middle['last'] === 50 && array_key_first($middle['items']) === 'fixture-26', 'Middle page range');
$last = ops_page($records, 'flagged_page', ['flagged_page' => '99999999999999999999999999']);
check($last['page'] === 3 && count($last['items']) === 11 && $last['last'] === 61, 'Out-of-range clamps to last page');
foreach (['-3', 'bad', ['2'], '2.3', '<script>'] as $invalid) check(ops_page($records, 'flagged_page', ['flagged_page' => $invalid])['page'] === 1, 'Invalid query rejected');
$empty = ops_page([], 'visitors_page', ['visitors_page' => '99']);
check($empty['first'] === 0 && $empty['last'] === 0 && $empty['page'] === 1, 'Empty page');
$query = ['visitors_page' => '3', 'events_page' => '4', 'csrf' => 'must-not-be-in-a-link'];
$url = ops_page_url('blocked_page', 2, 'blocked', $query);
check(str_contains($url, 'visitors_page=3') && str_contains($url, 'events_page=4') && str_contains($url, 'blocked_page=2') && !str_contains($url, 'csrf'), 'Independent page state without unrelated parameters');
ob_start();
ops_pagination($middle, 'flagged_page', 'Flagged <activity>', 'flagged', $query);
$html = ob_get_clean();
check(str_contains($html, 'aria-current="page"') && str_contains($html, 'Previous') && str_contains($html, 'Next') && !str_contains($html, '<activity>'), 'Accessible escaped controls');
echo "Pagination checks passed (first/middle/last/empty/malformed/state/escaping).\n";
