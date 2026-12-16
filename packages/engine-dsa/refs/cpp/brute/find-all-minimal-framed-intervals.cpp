vector<vector<int>> solve(vector<int>& seq) {
    int n = seq.size();
    vector<pair<int, int>> framed;
    for (int L = 0; L < n; L++) {
        int lo = seq[L], hi = seq[L];
        for (int R = L + 1; R < n; R++) {
            lo = min(lo, seq[R]);
            hi = max(hi, seq[R]);
            if (lo == seq[L] && hi == seq[R] && hi - lo == R - L) framed.push_back({L, R});
        }
    }
    vector<vector<int>> result;
    for (auto& f : framed) {
        bool minimal = true;
        for (auto& g : framed) {
            if (f.first <= g.first && g.second <= f.second && g.second - g.first < f.second - f.first) minimal = false;
        }
        if (minimal) result.push_back({f.first + 1, f.second + 1});
    }
    return result;
}
