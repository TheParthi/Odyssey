def solve(s: str) -> bool:
    quotient = ''
    rem = 0
    for ch in s:
        cur = rem * 10 + int(ch)
        quotient += str(cur // 9)
        rem = cur % 9
    return rem == 0
