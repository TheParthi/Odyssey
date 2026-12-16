from typing import Any, List, Optional

def solve(n: int, k: int) -> str:
    all_s = []
    for i in range(n):
        for j in range(i + 1, n):
            chars = ['a'] * n
            chars[i] = 'b'
            chars[j] = 'b'
            all_s.append(''.join(chars))
    all_s.sort()
    return all_s[k - 1]
