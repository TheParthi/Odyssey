def solve(pattern: str, s: str) -> bool:
    mp = {}
    used = set()

    def match(i, j):
        if i == len(pattern):
            return j == len(s)
        c = pattern[i]
        if c in mp:
            w = mp[c]
            if not s.startswith(w, j):
                return False
            return match(i + 1, j + len(w))
        for end in range(j + 1, len(s) - (len(pattern) - i - 1) + 1):
            w = s[j:end]
            if w in used:
                continue
            mp[c] = w
            used.add(w)
            if match(i + 1, end):
                return True
            del mp[c]
            used.discard(w)
        return False

    return match(0, 0)
