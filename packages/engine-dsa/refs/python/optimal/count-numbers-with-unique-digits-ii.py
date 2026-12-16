def solve(a: int, b: int) -> int:
    def perm(n, r):
        p = 1
        for t in range(r):
            p *= n - t
        return p

    def up_to(x):
        s = str(x)
        length = len(s)
        total = 0
        for k in range(1, length):
            total += 9 * perm(9, k - 1)
        used = [False] * 10
        for i in range(length):
            top = int(s[i])
            for d in range(1 if i == 0 else 0, top):
                if not used[d]:
                    total += perm(9 - i, length - i - 1)
            if used[top]:
                return total
            used[top] = True
        return total + 1

    return up_to(b) - (up_to(a - 1) if a > 1 else 0)
