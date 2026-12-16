def solve(s: str) -> int:
    last = [-1] * 26
    left = 0
    answer = 0
    for j, ch in enumerate(s):
        c = ord(ch) - 97
        if last[c] >= left:
            left = last[c] + 1
        last[c] = j
        answer += j - left + 1
    return answer
