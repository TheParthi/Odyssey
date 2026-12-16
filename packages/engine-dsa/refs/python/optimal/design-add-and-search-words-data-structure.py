from typing import List, Optional


def solve(ops: List[List[str]]) -> List[Optional[bool]]:
    root = {}

    def search(n, w, i):
        if i == len(w):
            return '$' in n
        c = w[i]
        if c != '.':
            return c in n and search(n[c], w, i + 1)
        return any(search(k, w, i + 1) for ch, k in n.items() if ch != '$')

    out = []
    for op, w in ops:
        if op == 'add':
            n = root
            for ch in w:
                n = n.setdefault(ch, {})
            n['$'] = True
            out.append(None)
        else:
            out.append(search(root, w, 0))
    return out
