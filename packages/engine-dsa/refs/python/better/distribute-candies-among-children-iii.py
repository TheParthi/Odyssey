def solve(n: int, limit: int) -> int:
    count = 0
    for x in range(min(n, limit) + 1):
        rest = n - x
        lo = max(0, rest - limit)
        hi = min(limit, rest)
        if lo <= hi:
            count += hi - lo + 1
    return count
