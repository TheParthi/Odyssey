from typing import Any


def solve(o1: Any, o2: Any) -> bool:
    def norm(x):
        # JavaScript has one number type: 1.0 and 1 are the same value
        if isinstance(x, float) and not isinstance(x, bool) and x.is_integer():
            return int(x)
        return x

    def equal(a, b):
        a = norm(a)
        b = norm(b)
        a_bool = isinstance(a, bool)
        b_bool = isinstance(b, bool)
        if a_bool != b_bool:
            return False
        if a_bool:
            return a == b
        if a is None or b is None:
            return a is None and b is None
        if isinstance(a, str) or isinstance(b, str):
            return isinstance(a, str) and isinstance(b, str) and a == b
        if isinstance(a, (int, float)) or isinstance(b, (int, float)):
            return isinstance(a, (int, float)) and isinstance(b, (int, float)) and a == b
        if isinstance(a, list) != isinstance(b, list):
            return False
        if isinstance(a, list):
            if len(a) != len(b):
                return False
            for x, y in zip(a, b):
                if not equal(x, y):
                    return False
            return True
        if not isinstance(a, dict) or not isinstance(b, dict):
            return a is b
        if len(a) != len(b):
            return False
        for key in a:
            if key not in b or not equal(a[key], b[key]):
                return False
        return True

    return equal(o1, o2)
