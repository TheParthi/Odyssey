import json
from typing import Any


def solve(obj1: Any, obj2: Any) -> Any:
    def text(v):
        return json.dumps(v, separators=(',', ':'), ensure_ascii=False)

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

    def keys(x):
        return [str(i) for i in range(len(x))] if isinstance(x, list) else list(x.keys())

    def at(x, key):
        return x[int(key)] if isinstance(x, list) else x[key]

    def diff(a, b):
        if text(a) == text(b):
            return {}
        ka, kb = kind(a), kind(b)
        if ka != kb or ka not in ('object', 'array'):
            return [a, b]
        out = {}
        keys_b = keys(b)
        for key in keys(a):
            shared = False
            for other in keys_b:
                if other == key:
                    shared = True
            if shared:
                sub = diff(at(a, key), at(b, key))
                if len(sub) > 0:
                    out[key] = sub
        return out

    return diff(obj1, obj2)
