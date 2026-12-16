from typing import Any, List, Optional

def solve(ops: List[List[str]]) -> List[Optional[bool]]:
    words = []
    out = []
    for op, p in ops:
        if op == 'add':
            words.append(p)
            out.append(None)
            continue
        ok = False
        for w in words:
            ok = len(w) == len(p)
            j = 0
            while j < len(p) and ok:
                ok = p[j] == '.' or p[j] == w[j]
                j += 1
            if ok:
                break
        out.append(ok)
    return out
