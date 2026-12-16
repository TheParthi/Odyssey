from typing import List


def solve(s: str) -> List[int]:
    vows = "aeiouAEIOU"
    vowels = 0
    for ch in s:
        if ch in vows:
            vowels += 1
    consonants = 0
    for ch in s:
        if ch.isalpha() and ch not in vows:
            consonants += 1
    spaces = 0
    for ch in s:
        if ch == " ":
            spaces += 1
    return [vowels, consonants, spaces]
