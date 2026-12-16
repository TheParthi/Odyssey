def solve(s: str, k: int) -> str:
    t = s
    merged = True
    while merged:
        merged = False
        i = 0
        while i < len(t) and not merged:
            j = i + 1
            while j <= i + k and j < len(t) and not merged:
                if t[i] == t[j]:
                    t = t[:j] + t[j + 1:]
                    merged = True
                j += 1
            i += 1
    return t
