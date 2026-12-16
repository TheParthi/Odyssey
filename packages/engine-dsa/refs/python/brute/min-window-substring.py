def solve(s: str, t: str) -> str:
    best = ""
    for i in range(len(s)):
        need = {}
        for c in t:
            need[c] = need.get(c, 0) + 1
        missing = len(t)
        for j in range(i, len(s)):
            if need.get(s[j], 0) > 0:
                missing -= 1
            need[s[j]] = need.get(s[j], 0) - 1
            if missing == 0:
                if best == "" or j - i + 1 < len(best):
                    best = s[i:j + 1]
                break
    return best
