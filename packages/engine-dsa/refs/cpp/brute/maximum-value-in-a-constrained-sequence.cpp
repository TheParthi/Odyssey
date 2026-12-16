int solve(int n, vector<vector<int>>& restrictions, vector<int>& diff) {
    vector<vector<int>> caps;
    caps.push_back({0, 0});
    for (auto& r : restrictions) caps.push_back(r);
    long long best = 0;
    for (int i = 0; i < n; i++) {
        long long high = LLONG_MAX;
        for (auto& cp : caps) {
            long long reach = cp[1];
            for (int s = min(cp[0], i); s < max(cp[0], i); s++) reach += diff[s];
            high = min(high, reach);
        }
        best = max(best, high);
    }
    return (int)best;
}
