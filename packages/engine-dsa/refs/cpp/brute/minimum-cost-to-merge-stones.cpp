int solve(vector<int>& stones, int k) {
    int n = stones.size();
    if ((n - 1) % (k - 1) != 0) return -1;
    const long long INF = LLONG_MAX / 4;
    vector<long long> pre(n + 1, 0);
    for (int i = 0; i < n; i++) pre[i + 1] = pre[i] + stones[i];
    function<long long(int, int, int)> cost = [&](int i, int j, int piles) -> long long {
        if (i == j) return piles == 1 ? 0 : INF;
        if (piles == 1) { long long c = cost(i, j, k); return c >= INF ? INF : c + pre[j + 1] - pre[i]; }
        long long best = INF;
        for (int m = i; m < j; m++) {
            long long a = cost(i, m, 1);
            if (a >= INF) continue;
            long long b = cost(m + 1, j, piles - 1);
            if (b >= INF) continue;
            best = min(best, a + b);
        }
        return best;
    };
    return (int)cost(0, n - 1, 1);
}
