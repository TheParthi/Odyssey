long long solve(int n, vector<vector<int>>& flights) {
    const long long INF = LLONG_MAX / 4;
    long long best = INF;
    int m = flights.size();
    for (int k = 0; k < m; k++) {
        vector<long long> d(n + 1, INF);
        d[1] = 0;
        for (int round = 1; round < n; round++) {
            for (int e = 0; e < m; e++) {
                int u = flights[e][0], v = flights[e][1], w = flights[e][2];
                long long price = e == k ? w / 2 : w;
                if (d[u] < INF && d[u] + price < d[v]) d[v] = d[u] + price;
            }
        }
        if (d[n] < best) best = d[n];
    }
    return best;
}
