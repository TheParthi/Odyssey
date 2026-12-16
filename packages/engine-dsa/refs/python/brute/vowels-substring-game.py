from typing import Any, List, Optional

def solve(s: str) -> bool:
    memo = {}

    def wins(t, alice):
        key = ('A:' if alice else 'B:') + t
        if key in memo:
            return memo[key]
        result = False
        i = 0
        while i < len(t) and not result:
            vowels = 0
            j = i
            while j < len(t) and not result:
                if t[j] in 'aeiou':
                    vowels += 1
                if vowels % 2 == (1 if alice else 0):
                    result = not wins(t[:i] + t[j + 1:], not alice)
                j += 1
            i += 1
        memo[key] = result
        return result

    return wins(s, True)
