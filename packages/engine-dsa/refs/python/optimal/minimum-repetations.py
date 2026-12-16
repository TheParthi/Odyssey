def solve(a: str, b: str) -> int:
    q = -(-len(b) // len(a))
    rep = a * q
    if b in rep:
        return q
    if b in rep + a:
        return q + 1
    return -1
