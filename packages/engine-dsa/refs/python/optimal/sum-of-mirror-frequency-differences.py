def solve(s: str) -> int:
    freq = {}
    for ch in s:
        freq[ch] = freq.get(ch, 0) + 1
    total = 0
    for c, fc in freq.items():
        code = ord(c)
        m = chr(219 - code) if code >= 97 else chr(105 - code)
        fm = freq.get(m, 0)
        if c < m or fm == 0:
            total += abs(fc - fm)
    return total
