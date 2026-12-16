vector<vector<string>> solve(string& s) {
    vector<vector<string>> out;
    int n = s.size();
    long long limit = n == 0 ? 1 : 1LL << (n - 1);
    for (long long mask = 0; mask < limit; mask++) {
        vector<string> parts;
        int from = 0;
        for (int k = 1; k <= n; k++) {
            if (k < n && !((mask >> (k - 1)) & 1)) continue;
            parts.push_back(s.substr(from, k - from));
            from = k;
        }
        bool ok = true;
        for (auto& p : parts)
            if (!equal(p.begin(), p.end(), p.rbegin())) ok = false;
        if (ok) out.push_back(parts);
    }
    return out;
}
