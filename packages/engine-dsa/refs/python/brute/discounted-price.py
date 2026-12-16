def solve(P: int, D: int) -> float:
    off = 0
    for _ in range(D):
        off += P
    pay = 100 * P - off
    return pay / 100
