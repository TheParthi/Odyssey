static string joinComma(const vector<int>& p) {
    string s;
    for (size_t i = 0; i < p.size(); i++) {
        if (i) s += ',';
        s += to_string(p[i]);
    }
    return s;
}

vector<vector<int>> solve(vector<int>& candidates, int target) {
    vector<int> a = candidates;
    sort(a.begin(), a.end());
    set<string> seen;
    vector<vector<int>> out;
    for (long long mask = 0; mask < (1LL << a.size()); mask++) {
        vector<int> pick;
        long long sum = 0;
        for (size_t k = 0; k < a.size(); k++)
            if ((mask >> k) & 1) {
                pick.push_back(a[k]);
                sum += a[k];
            }
        if (sum != target) continue;
        if (seen.insert(joinComma(pick)).second) out.push_back(pick);
    }
    sort(out.begin(), out.end(), [](const vector<int>& x, const vector<int>& y) { return joinComma(x) < joinComma(y); });
    return out;
}
