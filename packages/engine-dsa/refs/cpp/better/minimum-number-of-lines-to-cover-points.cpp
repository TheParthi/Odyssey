static int coverMLM(vector<vector<int>>& p, int n, int full, int mask, vector<int>& memo) {
    if (mask == full) return 0;
    if (memo[mask] != -1) return memo[mask];
    int i = 0;
    while (mask & (1 << i)) i++;
    int best = 1;
    if ((mask | (1 << i)) != full) {
        best = n;
        for (int j = i + 1; j < n; j++) {
            if (!(mask & (1 << j))) {
                int next = mask;
                for (int k = 0; k < n; k++)
                    if ((long long)(p[j][0] - p[i][0]) * (p[k][1] - p[i][1]) == (long long)(p[j][1] - p[i][1]) * (p[k][0] - p[i][0])) next |= 1 << k;
                best = min(best, 1 + coverMLM(p, n, full, next, memo));
            }
        }
    }
    return memo[mask] = best;
}

int solve(vector<vector<int>>& points) {
    int n = points.size();
    vector<int> memo(1 << n, -1);
    return coverMLM(points, n, (1 << n) - 1, 0, memo);
}
