def solve(n: int) -> int:
    composite = [False] * (n + 1)
    p = 2
    while p * p <= n:
        if not composite[p]:
            for m in range(p * p, n + 1, p):
                composite[m] = True
        p += 1
    total = 0
    best = 0
    for p in range(2, n + 1):
        if composite[p]:
            continue
        total += p
        if total > n:
            break
        if not composite[total]:
            best = total
    return best
