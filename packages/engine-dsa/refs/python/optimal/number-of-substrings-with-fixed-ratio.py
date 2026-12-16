def solve(s: str, num1: int, num2: int) -> int:
    seen = {0: 1}
    total = 0
    count = 0
    for ch in s:
        total += num2 if ch == '0' else -num1
        c = seen.get(total, 0)
        count += c
        seen[total] = c + 1
    return count
