def solve(s: str) -> str:
    freq = {}
    for ch in s:
        freq[ch] = freq.get(ch, 0) + 1
    return ','.join(ch for ch in s if freq[ch] == 1)
