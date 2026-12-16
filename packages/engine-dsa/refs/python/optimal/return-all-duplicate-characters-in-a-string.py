def solve(s: str) -> str:
    count = [0] * 26
    for ch in s:
        count[ord(ch) - 97] += 1
    parts = []
    for c in range(26):
        if count[c] > 1:
            parts.append(chr(97 + c) + str(count[c]))
    return " ".join(parts)
