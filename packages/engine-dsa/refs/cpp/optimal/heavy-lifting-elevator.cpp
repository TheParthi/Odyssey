int solve(int x, vector<int>& weights) {
    int n = weights.size(), full = 1 << n;
    vector<int> rides(full, n + 1);
    vector<long long> last(full, 0);
    rides[0] = 1;
    for (int mask = 0; mask < full; mask++) {
        for (int p = 0; p < n; p++) {
            if ((mask & (1 << p)) == 0) {
                int next = mask | (1 << p);
                int r = rides[mask];
                long long load = last[mask] + weights[p];
                if (load > x) { r++; load = weights[p]; }
                if (r < rides[next] || (r == rides[next] && load < last[next])) { rides[next] = r; last[next] = load; }
            }
        }
    }
    return rides[full - 1];
}
