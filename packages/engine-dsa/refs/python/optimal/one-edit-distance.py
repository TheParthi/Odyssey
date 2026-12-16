def solve(s: str, t: str) -> bool:
    a, b = (s, t) if len(s) <= len(t) else (t, s)
    if len(b) - len(a) > 1:
        return False
    for i in range(len(a)):
        if a[i] != b[i]:
            skip = 1 if len(a) == len(b) else 0
            for k in range(i + skip, len(a)):
                if a[k] != b[k + 1 - skip]:
                    return False
            return True
    return len(b) - len(a) == 1
