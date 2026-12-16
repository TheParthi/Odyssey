static int skipT[10][10];
static bool usedT[10];
static int walkP(int cur, int len, int m, int n) {
    int total = len >= m ? 1 : 0;
    if (len == n) return total;
    usedT[cur] = true;
    for (int next = 1; next <= 9; next++)
        if (!usedT[next] && (skipT[cur][next] == 0 || usedT[skipT[cur][next]])) total += walkP(next, len + 1, m, n);
    usedT[cur] = false;
    return total;
}

int solve(int m, int n) {
    memset(skipT, 0, sizeof skipT);
    memset(usedT, 0, sizeof usedT);
    int pairs[8][3] = { {1,3,2}, {4,6,5}, {7,9,8}, {1,7,4}, {2,8,5}, {3,9,6}, {1,9,5}, {3,7,5} };
    for (auto& p : pairs) { skipT[p[0]][p[1]] = p[2]; skipT[p[1]][p[0]] = p[2]; }
    return 4 * walkP(1, 1, m, n) + 4 * walkP(2, 1, m, n) + walkP(5, 1, m, n);
}
