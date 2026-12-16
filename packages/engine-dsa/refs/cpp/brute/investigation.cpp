struct InvestigationSearch {
    int n;
    const vector<vector<int>>* flights;
    vector<bool> seen;
    long long best = LLONG_MAX, count = 0;
    int fewest = INT_MAX, most = 0;

    void walk(int u, long long cost, int used) {
        if (u == n) {
            if (cost < best) {
                best = cost;
                count = 1;
                fewest = used;
                most = used;
            } else if (cost == best) {
                count++;
                fewest = min(fewest, used);
                most = max(most, used);
            }
            return;
        }
        seen[u] = true;
        for (auto& f : *flights) {
            if (f[0] == u && !seen[f[1]]) walk(f[1], cost + f[2], used + 1);
        }
        seen[u] = false;
    }
};

vector<int> solve(int n, vector<vector<int>>& flights) {
    InvestigationSearch s;
    s.n = n;
    s.flights = &flights;
    s.seen.assign(n + 1, false);
    s.walk(1, 0, 0);
    return {(int) s.best, (int) (s.count % 1000000007LL), s.fewest, s.most};
}
