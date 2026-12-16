def solve(s: str) -> str:
    small = "abcdefghijklmnopqrstuvwxyz"
    big = "ABCDEFGHIJKLMNOPQRSTUVWXYZ"
    out = ""
    for c in s:
        a = small.find(c)
        b = big.find(c)
        if a >= 0:
            out += big[a]
        elif b >= 0:
            out += small[b]
        else:
            out += c
    return out
