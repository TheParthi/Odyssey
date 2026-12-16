from typing import Any


def solve(arr: Any) -> Any:
    seen = set()
    flat = []

    def walk(v, path, row):
        if isinstance(v, dict):
            for k in v:
                walk(v[k], k if path == '' else path + '.' + k, row)
        elif isinstance(v, list):
            for i, x in enumerate(v):
                k = str(i)
                walk(x, k if path == '' else path + '.' + k, row)
        else:
            row[path] = v
            seen.add(path)

    for item in arr:
        row = {}
        walk(item, '', row)
        flat.append(row)
    cols = sorted(seen)
    matrix = [cols]
    for r in flat:
        matrix.append([r[c] if c in r else '' for c in cols])
    return matrix
