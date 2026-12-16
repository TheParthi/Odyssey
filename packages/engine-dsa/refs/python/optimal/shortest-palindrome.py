def solve(s: str) -> str:
    t = s + '#' + s[::-1]
    lps = [0] * len(t)
    length = 0
    i = 1
    while i < len(t):
        if t[i] == t[length]:
            length += 1
            lps[i] = length
            i += 1
        elif length > 0:
            length = lps[length - 1]
        else:
            i += 1
    keep = lps[-1]
    return s[keep:][::-1] + s
