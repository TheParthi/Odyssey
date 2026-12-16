def solve(n: int) -> str:
    ch = '0'
    for _ in range(n):
        ch = chr(ord(ch) + 1)
    return ch
