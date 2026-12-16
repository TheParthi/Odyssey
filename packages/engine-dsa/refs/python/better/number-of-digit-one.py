def solve(n: int) -> int:
    digits = [int(c) for c in str(n)]
    memo = {}

    def count(pos: int, ones: int, tight: bool) -> int:
        if pos == len(digits):
            return ones
        key = (pos, ones)
        if not tight and key in memo:
            return memo[key]
        top = digits[pos] if tight else 9
        total = 0
        for d in range(top + 1):
            total += count(pos + 1, ones + (1 if d == 1 else 0), tight and d == top)
        if not tight:
            memo[key] = total
        return total

    return count(0, 0, True)
