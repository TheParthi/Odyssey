def solve(s: str) -> int:
    t = s.lstrip()
    k = 1 if t[:1] in ('+', '-') else 0
    digits = ''
    while k < len(t) and '0' <= t[k] <= '9':
        digits += t[k]
        k += 1
    digits = digits.lstrip('0')
    if digits == '':
        return 0
    neg = t[0] == '-'
    if len(digits) > 10:
        return -2147483648 if neg else 2147483647
    n = int(digits) * (-1 if neg else 1)
    return min(2147483647, max(-2147483648, n))
