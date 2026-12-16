def solve(s: str) -> int:
    n = len(s)
    total = 0
    for mask in range(1, 1 << n):
        pick = [s[j] for j in range(n) if (mask >> j) & 1]
        sizes = {pick.count(ch) for ch in pick}
        if len(sizes) == 1:
            total += 1
    return total % 1000000007
