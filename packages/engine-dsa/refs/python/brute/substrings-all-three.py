def solve(s: str) -> int:
    total = 0
    for i in range(len(s)):
        seen = {"a": 0, "b": 0, "c": 0}
        for j in range(i, len(s)):
            seen[s[j]] = 1
            if seen["a"] + seen["b"] + seen["c"] == 3:
                total += 1
    return total
