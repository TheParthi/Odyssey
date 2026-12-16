from collections import Counter

WORDS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine']


def solve(n: int) -> int:
    cnt = Counter(''.join(WORDS[int(d)] for d in str(n)))
    return sum(1 for c in cnt.values() if c % 2 == 1)
