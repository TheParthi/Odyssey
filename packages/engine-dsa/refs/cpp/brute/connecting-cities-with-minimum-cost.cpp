int solve(int n, vector<vector<int>>& connections) {
    int m = connections.size();
    long long best = -1;
    for (long long mask = 0; mask < (1LL << m); mask++) {
        if (__builtin_popcountll(mask) != n - 1) continue;
        vector<int> label(n);
        for (int i = 0; i < n; i++) label[i] = i;
        long long total = 0;
        int pieces = n;
        for (int e = 0; e < m; e++) {
            if ((mask >> e) & 1) {
                int a = connections[e][0], b = connections[e][1];
                total += connections[e][2];
                if (label[a] != label[b]) {
                    int old = label[b], nw = label[a];
                    for (int i = 0; i < n; i++) if (label[i] == old) label[i] = nw;
                    pieces--;
                }
            }
        }
        if (pieces == 1 && (best == -1 || total < best)) best = total;
    }
    return (int)best;
}
