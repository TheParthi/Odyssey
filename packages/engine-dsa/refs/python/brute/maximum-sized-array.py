def solve(s: int) -> int:
    best = 1
    for n in range(2, 11):
        or_total = 0
        for j in range(n):
            for k in range(n):
                or_total += j | k
        total = n * (n - 1) // 2 * or_total
        if total > s:
            break
        best = n
    return best
