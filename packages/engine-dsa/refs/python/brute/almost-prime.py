def solve(n: int) -> int:
    total = 0
    for k in range(2, n + 1):
        m = k
        distinct = 0
        d = 2
        while d * d <= m:
            if m % d == 0:
                distinct += 1
                while m % d == 0:
                    m //= d
            d += 1
        if m > 1:
            distinct += 1
        if distinct == 2:
            total += 1
    return total
