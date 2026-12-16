def solve(ch: str) -> int:
    digits = '0123456789'
    k = 0
    while digits[k] != ch:
        k += 1
    return k
