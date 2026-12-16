import json
from typing import Any


def solve(o1: Any, o2: Any) -> bool:
    def canon(x):
        if isinstance(x, float) and x.is_integer():
            # JavaScript has one number type: 1.0 is written as 1
            x = int(x)
        if isinstance(x, list):
            items = []
            for item in x:
                items.append(canon(item))
            return '[' + ','.join(items) + ']'
        if isinstance(x, dict):
            parts = []
            for key in sorted(x.keys()):
                parts.append(json.dumps(key) + ':' + canon(x[key]))
            return '{' + ','.join(parts) + '}'
        return json.dumps(x)

    left = canon(o1)
    right = canon(o2)
    return left == right
