def solve(n: int, k: int) -> str:
    digits = list(range(1, n + 1))
    fact = 1
    for d in digits:
        fact *= d
    rank = k - 1
    answer = ''
    while digits:
        fact //= len(digits)
        pick = rank // fact
        rank %= fact
        answer += str(digits.pop(pick))
    return answer
