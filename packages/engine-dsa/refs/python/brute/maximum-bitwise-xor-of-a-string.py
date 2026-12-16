def solve(s: str, t: str) -> str:
    n = len(s)
    ones = t.count('1')
    sv = int(s, 2)
    best = 0
    for mask in range(1 << n):
        bits = 0
        left = mask
        while left > 0:
            bits += left & 1
            left >>= 1
        if bits == ones:
            best = max(best, sv ^ mask)
    return bin(best)[2:].rjust(n, '0')
