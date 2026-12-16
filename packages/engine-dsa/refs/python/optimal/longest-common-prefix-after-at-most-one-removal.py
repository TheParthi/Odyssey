def solve(s: str, t: str) -> int:
    i = j = 0
    removed = False
    while i < len(s) and j < len(t):
        if s[i] == t[j]:
            i += 1
            j += 1
        elif not removed:
            removed = True
            i += 1
        else:
            break
    return j
