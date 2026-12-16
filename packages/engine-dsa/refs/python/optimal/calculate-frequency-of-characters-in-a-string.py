def solve(s: str) -> str:
    counts = [0] * 26
    for ch in s:
        counts[ord(ch) - 97] += 1
    return ' '.join(chr(97 + c) + str(counts[c]) for c in range(26) if counts[c] > 0)
