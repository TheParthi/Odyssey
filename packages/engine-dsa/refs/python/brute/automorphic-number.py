def solve(n: int) -> bool:
    sq = str(n * n)
    t = str(n)
    for k in range(1, len(t) + 1):
        if sq[len(sq) - k] != t[len(t) - k]:
            return False
    return True
