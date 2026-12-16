def solve(s: str) -> str:
    t = s
    i = 0
    while i < len(t):
        if t[i] in "aeiou":
            t = t[:i] + t[i + 1:]
        else:
            i += 1
    return t
