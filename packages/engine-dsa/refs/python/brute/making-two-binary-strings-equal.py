def solve(s: str, t: str, flipCost: int, swapCost: int, crossCost: int) -> int:
    a = 0
    b = 0
    for i in range(len(s)):
        if s[i] == '0' and t[i] == '1':
            a += 1
        elif s[i] == '1' and t[i] == '0':
            b += 1
    best = None
    for k in range(min(a, b) + 1):
        same = (a - k) // 2 + (b - k) // 2
        for m in range(same + 1):
            cost = k * swapCost + m * (swapCost + crossCost) + (a + b - 2 * k - 2 * m) * flipCost
            if best is None or cost < best:
                best = cost
    return best
