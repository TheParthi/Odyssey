int solve(vector<int>& blocks, int split) {
    int n = blocks.size();
    int full = (1 << n) - 1;
    vector<long long> best(1 << n, LLONG_MAX);
    for (int i = 0; i < n; i++) best[1 << i] = blocks[i];
    for (int mask = 1; mask <= full; mask++) {
        for (int part = (mask - 1) & mask; part > 0; part = (part - 1) & mask) {
            long long t = split + max(best[part], best[mask ^ part]);
            if (t < best[mask]) best[mask] = t;
        }
    }
    return (int)best[full];
}
