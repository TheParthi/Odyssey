def solve(n: str) -> str:
    value = int(n)
    for length in range(value.bit_length(), 2, -1):
        lo, hi = 2, value - 1
        while lo <= hi:
            mid = (lo + hi) // 2
            total = 0
            t = 0
            while t < length and total <= value:
                total = total * mid + 1
                t += 1
            if total == value:
                return str(mid)
            if total < value:
                lo = mid + 1
            else:
                hi = mid - 1
    return str(value - 1)
