vector<vector<int>> solve(vector<int>& queries) {
    int mx = 0;
    for (int q : queries) mx = max(mx, q);
    vector<int> spf(mx + 1, 0);
    for (int p = 2; p <= mx; p++) {
        if (spf[p] != 0) continue;
        for (int m = p; m <= mx; m += p) if (spf[m] == 0) spf[m] = p;
    }
    vector<vector<int>> out;
    for (int q : queries) {
        vector<int> f;
        int x = q;
        while (x > 1) {
            f.push_back(spf[x]);
            x /= spf[x];
        }
        out.push_back(f);
    }
    return out;
}
