def solve(s: str) -> int:
    halves = 'abcdefghijklm01234'
    total = 0
    for c in halves:
        code = ord(c)
        m = chr(219 - code) if code >= 97 else chr(105 - code)
        fc = 0
        fm = 0
        for ch in s:
            if ch == c:
                fc += 1
            if ch == m:
                fm += 1
        total += abs(fc - fm)
    return total
