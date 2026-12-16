def solve(s: str) -> str:
    parts = []
    for c in range(26):
        letter = chr(97 + c)
        count = 0
        for i in range(len(s)):
            if s[i] == letter:
                count += 1
        if count > 0:
            parts.append(letter + str(count))
    return ' '.join(parts)
