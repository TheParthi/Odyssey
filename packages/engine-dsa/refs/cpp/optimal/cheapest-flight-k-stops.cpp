int solve(int n, vector<vector<int>>& flights, int src, int dst, int k) {
    const long long INF = LLONG_MAX / 4;
    vector<long long> cost(n, INF);
    cost[src] = 0;
    for (int round = 0; round <= k; round++) {
        vector<long long> next = cost;
        for (auto& f : flights) {
            if (cost[f[0]] + f[2] < next[f[1]]) next[f[1]] = cost[f[0]] + f[2];
        }
        cost = next;
    }
    return cost[dst] >= INF ? -1 : (int)cost[dst];
}
