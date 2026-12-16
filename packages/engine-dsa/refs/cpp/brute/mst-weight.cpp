int solve(int n, vector<vector<int>>& edges) {
    int m = edges.size();
    long long best = LLONG_MAX;
    for (long long mask = 0; mask < (1LL << m); mask++) {
        if (__builtin_popcountll(mask) != n - 1) continue;
        vector<int> label(n);
        for (int i = 0; i < n; i++) label[i] = i;
        long long weight = 0;
        for (int i = 0; i < m; i++) {
            if (!((mask >> i) & 1)) continue;
            int lu = label[edges[i][0]], lv = label[edges[i][1]];
            if (lu == lv) { weight = LLONG_MAX; break; }
            for (int x = 0; x < n; x++) if (label[x] == lv) label[x] = lu;
            weight += edges[i][2];
        }
        if (weight < best) best = weight;
    }
    return (int)best;
}
