import copy
from typing import Any


def solve(obj1: Any, obj2: Any) -> Any:
    def kind_of(x):
        if isinstance(x, list):
            return 'array'
        if isinstance(x, dict):
            return 'object'
        return 'leaf'

    def merge(a, b):
        ka, kb = kind_of(a), kind_of(b)
        if ka != kb or ka == 'leaf':
            return copy.deepcopy(b)
        if ka == 'array':
            out = []
            for i in range(len(a)):
                found = False
                for j in range(len(b)):
                    if j == i:
                        found = True
                out.append(merge(a[i], b[i]) if found else copy.deepcopy(a[i]))
            for j in range(len(a), len(b)):
                out.append(copy.deepcopy(b[j]))
            return out
        out = {}
        keys_a = list(a.keys())
        keys_b = list(b.keys())
        for key in keys_a:
            found = False
            for other in keys_b:
                if other == key:
                    found = True
            out[key] = merge(a[key], b[key]) if found else copy.deepcopy(a[key])
        for key in keys_b:
            if key not in keys_a:
                out[key] = copy.deepcopy(b[key])
        return out

    return merge(obj1, obj2)
