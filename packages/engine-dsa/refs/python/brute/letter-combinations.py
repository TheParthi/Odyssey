from typing import List

KEYS = ['', '', 'abc', 'def', 'ghi', 'jkl', 'mno', 'pqrs', 'tuv', 'wxyz']


def solve(digits: str) -> List[str]:
    out = []
    for code in range(4 ** len(digits)):
        word = ''
        c = code
        for p in range(len(digits) - 1, -1, -1):
            letters = KEYS[int(digits[p])]
            word = (letters[c % 4] if c % 4 < len(letters) else '?') + word
            c //= 4
        if '?' not in word:
            out.append(word)
    return out
