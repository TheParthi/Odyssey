static int coverMLB(vector<vector<int>>& p, int n, int full, int mask) {
    if (mask == full) return 0;
    int i = 0;
    while (mask & (1 << i)) i++;
    if ((mask | (1 << i)) == full) return 1;
    int best = n;
    for (int j = i + 1; j < n; j++) {
        if (!(mask & (1 << j))) {
            int next = mask;
            for (int k = 0; k < n; k++)
                if ((long long)(p[j][0] - p[i][0]) * (p[k][1] - p[i][1]) == (long long)(p[j][1] - p[i][1]) * (p[k][0] - p[i][0])) next |= 1 << k;
            best = min(best, 1 + coverMLB(p, n, full, next));
        }
    }
    return best;
}

int solve(vector<vector<int>>& points) {
    int n = points.size();
    return coverMLB(points, n, (1 << n) - 1, 0);
}
