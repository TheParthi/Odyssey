def solve(s: int) -> int:
    top = 10
    or_sum = [0]
    for m in range(1, top + 1):
        add = m - 1
        for x in range(m - 1):
            add += 2 * ((m - 1) | x)
        or_sum.append(or_sum[m - 1] + add)
    lo, hi = 1, top
    while lo < hi:
        mid = (lo + hi + 1) // 2
        if mid * (mid - 1) // 2 * or_sum[mid] <= s:
            lo = mid
        else:
            hi = mid - 1
    return lo
