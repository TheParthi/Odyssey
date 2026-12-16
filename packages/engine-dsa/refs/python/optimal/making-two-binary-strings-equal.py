def solve(s: str, t: str, flipCost: int, swapCost: int, crossCost: int) -> int:
    a = b = 0
    for i in range(len(s)):
        if s[i] != t[i] and s[i] == '0':
            a += 1
        elif s[i] != t[i]:
            b += 1
    pairs = min(a, b)
    extra = abs(a - b)
    mixed = pairs * min(swapCost, 2 * flipCost)
    alike = (extra // 2) * min(swapCost + crossCost, 2 * flipCost)
    lone = (extra % 2) * flipCost
    return mixed + alike + lone
