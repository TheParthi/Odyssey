def solve(s: str) -> str:
    parts = []
    for i in range(len(s)):
        if s.index(s[i]) == i:
            count = 0
            for j in range(len(s)):
                if s[j] == s[i]:
                    count += 1
            if count > 1:
                parts.append(s[i] + str(count))
    parts.sort()
    return ' '.join(parts)
