def solve(s: str) -> str:
    small = "abcdefghijklmnopqrstuvwxyz"
    big = "ABCDEFGHIJKLMNOPQRSTUVWXYZ"
    out = ""
    for ch in s:
        nxt = ch
        for k in range(26):
            if small[k] == ch:
                nxt = small[(k + 1) % 26]
                break
            if big[k] == ch:
                nxt = big[(k + 1) % 26]
                break
        out += nxt
    return out
