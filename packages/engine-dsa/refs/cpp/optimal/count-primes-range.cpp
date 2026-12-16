vector<int> solve(vector<vector<int>>& queries) {
    int mx = 0;
    for (auto& q : queries) mx = max(mx, q[1]);
    vector<bool> composite(mx + 1, false);
    vector<int> prefix(mx + 1, 0);
    for (int p = 2; p <= mx; p++) {
        if (!composite[p]) {
            for (long long m = (long long)p * p; m <= mx; m += p) composite[m] = true;
        }
        prefix[p] = prefix[p - 1] + (composite[p] ? 0 : 1);
    }
    vector<int> out;
    for (auto& q : queries) out.push_back(prefix[q[1]] - prefix[q[0] - 1]);
    return out;
}
