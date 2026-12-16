def solve(sentence: str, k: int) -> int:
    lens = [len(w) for w in sentence.split(' ')]
    n = len(lens)

    def cut(i):
        best = float('inf')
        length = -1
        for j in range(i, n):
            length += lens[j] + 1
            if length > k:
                break
            if j == n - 1:
                return 0
            best = min(best, (k - length) * (k - length) + cut(j + 1))
        return best

    return cut(0)
