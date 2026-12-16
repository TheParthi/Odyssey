from typing import List


def solve(equations: List[List[str]], values: List[float]) -> bool:
    parent, ratio, size = {}, {}, {}
    for i, (a, b) in enumerate(equations):
        for name in (a, b):
            if name not in parent:
                parent[name] = name
                ratio[name] = 1.0
                size[name] = 1
        ra, wa = a, 1.0
        while parent[ra] != ra:
            wa *= ratio[ra]
            ra = parent[ra]
        rb, wb = b, 1.0
        while parent[rb] != rb:
            wb *= ratio[rb]
            rb = parent[rb]
        if ra == rb:
            if abs(wa / wb - values[i]) >= 1e-5:
                return True
        elif size[ra] < size[rb]:
            parent[ra] = rb
            ratio[ra] = values[i] * wb / wa
            size[rb] += size[ra]
        else:
            parent[rb] = ra
            ratio[rb] = wa / (values[i] * wb)
            size[ra] += size[rb]
    return False
