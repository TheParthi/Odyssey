from typing import List


def solve(words: List[str]) -> int:
    n = len(words)
    from_left = from_right = 0
    for j in range(n - 1, 0, -1):
        if words[j] != words[0]:
            from_left = j + 1
            break
    for i in range(n - 1):
        if words[i] != words[n - 1]:
            from_right = n - i
            break
    return max(from_left, from_right)
