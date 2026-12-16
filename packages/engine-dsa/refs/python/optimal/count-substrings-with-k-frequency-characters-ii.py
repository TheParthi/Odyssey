def solve(s: str, k: int) -> int:
    count = {}
    left = 0
    answer = 0
    for right, ch in enumerate(s):
        count[ch] = count.get(ch, 0) + 1
        while count[ch] >= k:
            count[s[left]] -= 1
            left += 1
        answer += left
    return answer
