def solve(expr: str) -> int:
    n = len(expr)
    T = [[0] * n for _ in range(n)]
    F = [[0] * n for _ in range(n)]
    for i in range(n - 1, -1, -2):
        T[i][i] = 1 if expr[i] == 'T' else 0
        F[i][i] = 1 if expr[i] == 'F' else 0
        for j in range(i + 2, n, 2):
            for k in range(i + 1, j, 2):
                lt, lf, rt, rf = T[i][k - 1], F[i][k - 1], T[k + 1][j], F[k + 1][j]
                op = expr[k]
                if op == '&':
                    yes = lt * rt
                elif op == '|':
                    yes = lt * rt + lt * rf + lf * rt
                else:
                    yes = lt * rf + lf * rt
                T[i][j] += yes
                F[i][j] += (lt + lf) * (rt + rf) - yes
    return T[0][n - 1]
