from typing import Any, List, Optional

_MISSING = object()


def solve(arr: Any) -> Any:
    cols = []

    def collect(v, path):
        if isinstance(v, dict):
            for k, x in v.items():
                collect(x, k if path == '' else path + '.' + k)
            return
        if isinstance(v, list):
            for i, x in enumerate(v):
                collect(x, str(i) if path == '' else path + '.' + str(i))
            return
        if path not in cols:
            cols.append(path)

    for item in arr:
        collect(item, '')
    cols.sort()
    matrix = [cols]
    for item in arr:
        row = []
        for col in cols:
            cur = item
            for key in col.split('.'):
                if isinstance(cur, dict) and key in cur:
                    cur = cur[key]
                elif isinstance(cur, list) and key.isdigit() and int(key) < len(cur):
                    cur = cur[int(key)]
                else:
                    cur = _MISSING
                    break
            row.append('' if cur is _MISSING or isinstance(cur, (dict, list)) else cur)
        matrix.append(row)
    return matrix
