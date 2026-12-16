def solve(s: str) -> int:
    total = 0
    for i in range(len(s)):
        for j in range(i, len(s)):
            freq = [0] * 26
            for k in range(i, j + 1):
                freq[ord(s[k]) - 97] += 1
            used = [f for f in freq if f > 0]
            total += max(used) - min(used)
    return total
