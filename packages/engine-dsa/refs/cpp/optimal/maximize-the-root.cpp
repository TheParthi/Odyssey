int solve(vector<int>& a, vector<int>& p) {
    int n = a.size();
    vector<long long> best(n, -1);
    for (int u = n - 1; u >= 1; u--) {
        long long f = a[u];
        if (best[u] != -1) {
            long long s = a[u] + best[u];
            f = min(best[u], s >= 0 ? s / 2 : -((-s + 1) / 2));
        }
        int q = p[u - 1];
        if (best[q] == -1 || f < best[q]) best[q] = f;
    }
    return (int)(a[0] + best[0]);
}
