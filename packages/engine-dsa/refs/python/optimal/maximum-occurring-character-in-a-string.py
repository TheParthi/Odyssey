def solve(s: str) -> str:
    counts = [0] * 26
    for ch in s:
        counts[ord(ch) - 97] += 1
    best = 0
    for c in range(1, 26):
        if counts[c] > counts[best]:
            best = c
    return chr(97 + best)
