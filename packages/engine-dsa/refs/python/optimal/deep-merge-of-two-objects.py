from typing import Any


def solve(obj1: Any, obj2: Any) -> Any:
    def is_box(x):
        return isinstance(x, (dict, list))

    def merge(a, b):
        if not is_box(a) or not is_box(b) or isinstance(a, list) != isinstance(b, list):
            return b
        if isinstance(a, list):
            for i in range(len(b)):
                if i < len(a):
                    a[i] = merge(a[i], b[i])
                else:
                    a.append(b[i])
            return a
        for key in b:
            a[key] = merge(a[key], b[key]) if key in a else b[key]
        return a

    return merge(obj1, obj2)
