from typing import List


def solve(equations: List[List[str]], values: List[float]) -> bool:
    adj = {}
    for i, (a, b) in enumerate(equations):
        found = -1
        stack = [(a, 1.0)]
        seen = {a}
        while stack:
            node, w = stack.pop()
            if node == b:
                found = w
                break
            for nxt, f in adj.get(node, []):
                if nxt not in seen:
                    seen.add(nxt)
                    stack.append((nxt, w * f))
        if found != -1 and abs(found - values[i]) >= 1e-5:
            return True
        adj.setdefault(a, []).append((b, values[i]))
        adj.setdefault(b, []).append((a, 1 / values[i]))
    return False
