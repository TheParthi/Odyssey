from typing import Any, List, Optional

def solve(n: int) -> int:
    words = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine']
    s = ''.join(words[int(d)] for d in str(n))
    odd = 0
    for i in range(len(s)):
        if s.index(s[i]) != i:
            continue
        count = 0
        for j in range(len(s)):
            if s[j] == s[i]:
                count += 1
        if count % 2 == 1:
            odd += 1
    return odd
