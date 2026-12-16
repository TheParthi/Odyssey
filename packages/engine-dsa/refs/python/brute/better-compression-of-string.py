from typing import Any, List, Optional


def solve(compressed: str) -> str:
    out = []
    n = len(compressed)
    for ch in 'abcdefghijklmnopqrstuvwxyz':
        total = 0
        i = 0
        while i < n:
            letter = compressed[i]
            j = i + 1
            while j < n and '0' <= compressed[j] <= '9':
                j += 1
            if letter == ch:
                total += int(compressed[i + 1:j])
            i = j
        if total > 0:
            out.append(ch + str(total))
    return ''.join(out)
