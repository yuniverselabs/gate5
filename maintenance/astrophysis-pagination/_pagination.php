<?php
declare(strict_types=1);

const OPS_PAGE_SIZE = 25;
const OPS_PAGE_KEYS = ['flagged_page', 'blocked_page', 'visitors_page', 'events_page'];

function ops_requested_page($value): int
{
    if (!is_string($value) || !preg_match('/^[0-9]+$/D', $value)) return 1;
    return max(1, (int) $value);
}

function ops_page(array $records, string $key, array $query): array
{
    $total = count($records);
    $pages = max(1, (int) ceil($total / OPS_PAGE_SIZE));
    $page = min($pages, ops_requested_page($query[$key] ?? null));
    $offset = ($page - 1) * OPS_PAGE_SIZE;
    return [
        'items' => array_slice($records, $offset, OPS_PAGE_SIZE, true),
        'page' => $page, 'pages' => $pages, 'total' => $total,
        'first' => $total === 0 ? 0 : $offset + 1,
        'last' => min($offset + OPS_PAGE_SIZE, $total),
    ];
}

function ops_page_url(string $key, int $page, string $anchor, array $query): string
{
    $state = [];
    foreach (OPS_PAGE_KEYS as $allowed) {
        $value = $allowed === $key ? $page : ops_requested_page($query[$allowed] ?? null);
        if ($value > 1) $state[$allowed] = $value;
    }
    $search = http_build_query($state, '', '&', PHP_QUERY_RFC3986);
    return '/observatory-ops-4e91c7/' . ($search === '' ? '' : '?' . $search) . '#' . rawurlencode($anchor);
}

function ops_pagination(array $result, string $key, string $label, string $anchor, array $query): void
{
    $escape = static fn($value): string => htmlspecialchars((string) $value, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
    echo '<nav class="pagination" aria-label="' . $escape($label . ' pagination') . '">';
    echo '<span class="muted">' . number_format($result['first']) . '–' . number_format($result['last']) . ' of ' . number_format($result['total']) . ' records</span>';
    if ($result['pages'] > 1) {
        $link = static function (int $page, string $text, string $aria) use ($key, $anchor, $query, $escape): void {
            echo '<a href="' . $escape(ops_page_url($key, $page, $anchor, $query)) . '" aria-label="' . $escape($aria) . '">' . $escape($text) . '</a>';
        };
        if ($result['page'] > 1) $link($result['page'] - 1, 'Previous', 'Previous page of ' . $label);
        $numbers = array_unique(array_merge([1], range(max(1, $result['page'] - 2), min($result['pages'], $result['page'] + 2)), [$result['pages']]));
        sort($numbers);
        $previous = 0;
        foreach ($numbers as $number) {
            if ($previous && $number > $previous + 1) echo '<span aria-hidden="true">…</span>';
            if ($number === $result['page']) echo '<span class="current" aria-current="page" aria-label="Page ' . $number . '">' . $number . '</span>';
            else $link($number, (string) $number, 'Page ' . $number . ' of ' . $label);
            $previous = $number;
        }
        if ($result['page'] < $result['pages']) $link($result['page'] + 1, 'Next', 'Next page of ' . $label);
    }
    echo '</nav>';
}
