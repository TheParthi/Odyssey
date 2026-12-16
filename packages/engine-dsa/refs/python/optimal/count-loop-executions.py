from typing import Any, List, Optional

def solve(queries: List[Query]) -> List[int]:
    out = []
    for q in queries:
        t, n = q.op, q.a1
        bits = n.bit_length()
        if t == 'A':
            out.append(n)
        elif t == 'B':
            out.append(n * (n + 1) // 2)
        elif t == 'C':
            out.append(bits)
        else:
            out.append(n * bits)
    return out
