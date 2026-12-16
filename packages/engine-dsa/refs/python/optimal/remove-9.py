def solve(n: int) -> int:
    rest, place, answer = n, 1, 0
    while rest > 0:
        answer += (rest % 9) * place
        rest //= 9
        place *= 10
    return answer
