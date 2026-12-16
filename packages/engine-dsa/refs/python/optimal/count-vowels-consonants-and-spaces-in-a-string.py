from typing import List


def solve(s: str) -> List[int]:
    vowels = consonants = spaces = 0
    for ch in s:
        low = ch.lower()
        if low in 'aeiou' and low != '':
            vowels += 1
        elif 'a' <= low <= 'z':
            consonants += 1
        elif ch == ' ':
            spaces += 1
    return [vowels, consonants, spaces]
