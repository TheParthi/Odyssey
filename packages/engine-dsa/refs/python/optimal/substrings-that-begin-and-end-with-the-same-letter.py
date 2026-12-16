def solve(s: str) -> int:
    seen = [0] * 26
    count = 0
    for ch in s:
        c = ord(ch) - 97
        seen[c] += 1
        count += seen[c]
    return count
