# Planted bug: equal timestamps are not tie-broken by id, so items sharing a timestamp are skipped by the cursor.
"""sd-031 Cursor vs offset pagination: inserts during scrolling shift offset pages but not cursor pages."""
from collections import Counter
from functools import cmp_to_key


def newest_first(a, b):
    if a["createdAt"] != b["createdAt"]:
        return -1 if b["createdAt"] < a["createdAt"] else 1
    return 0


def solve(input):
    size = input["pageSize"]
    if isinstance(size, bool) or size != int(size) or size < 1:
        raise ValueError("pageSize must be ≥ 1")
    size = int(size)
    items = list(input["items"])
    if len({i["id"] for i in items}) != len(items):
        raise ValueError("Item ids must be unique")
    cursor_pages, offset_pages = [], []
    cursor = None
    for page in range(1000):
        for ins in input["insertBeforePage"]:
            if ins["page"] == page:
                items.extend(ins["items"])
        ordered = sorted(items, key=cmp_to_key(newest_first))
        after = ordered if cursor is None else [i for i in ordered if newest_first(cursor, i) < 0]
        by_cursor = after[:size]
        by_offset = ordered[page * size:(page + 1) * size]
        if not by_cursor:
            break
        cursor_pages.append([i["id"] for i in by_cursor])
        offset_pages.append([i["id"] for i in by_offset])
        cursor = by_cursor[-1]
        if len(by_cursor) < size:
            break
    seen = Counter(i for p in offset_pages for i in p)
    return {"cursorPages": cursor_pages, "offsetPages": offset_pages, "duplicatesWithOffset": sorted(i for i, n in seen.items() if n > 1)}
