from typing import Any


def solve(obj1: Any, obj2: Any) -> Any:
    def kind(x):
        if isinstance(x, list):
            return 'array'
        if x is None:
            return 'null'
        if isinstance(x, bool):
            return 'boolean'
        if isinstance(x, (int, float)):
            return 'number'
        if isinstance(x, str):
            return 'string'
        return 'object'

    def items(x):
        return [(str(i), v) for i, v in enumerate(x)] if isinstance(x, list) else list(x.items())

    def diff(a, b):
        if kind(a) != kind(b):
            return [a, b]
        if not isinstance(a, (list, dict)):
            return {} if a == b else [a, b]
        bm = dict(items(b))
        out = {}
        for key, v in items(a):
            if key in bm:
                sub = diff(v, bm[key])
                if len(sub) > 0:
                    out[key] = sub
        return out

    return diff(obj1, obj2)
