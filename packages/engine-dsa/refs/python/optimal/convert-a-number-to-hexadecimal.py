def solve(num: int) -> str:
    if num == 0:
        return '0'
    digits = '0123456789abcdef'
    x = num & 0xFFFFFFFF
    out = ''
    while x:
        out = digits[x & 15] + out
        x >>= 4
    return out
