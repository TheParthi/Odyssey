bool solve(int n, vector<vector<int>>& edges) {
    for (long long mask = 0; mask < (1LL << n); mask++) {
        bool ok = true;
        for (auto& e : edges) {
            if (((mask >> e[0]) & 1) == ((mask >> e[1]) & 1)) { ok = false; break; }
        }
        if (ok) return true;
    }
    return false;
}
