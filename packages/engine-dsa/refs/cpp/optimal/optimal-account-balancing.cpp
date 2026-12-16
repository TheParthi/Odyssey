int solve(vector<vector<int>>& transactions) {
    vector<long long> bal(12, 0);
    for (auto& t : transactions) { bal[t[0]] += t[2]; bal[t[1]] -= t[2]; }
    vector<long long> debts;
    for (long long b : bal) if (b != 0) debts.push_back(b);
    int m = debts.size(), full = (1 << m) - 1;
    vector<long long> sum(full + 1, 0);
    vector<int> groups(full + 1, 0);
    for (int mask = 1; mask <= full; mask++) {
        int low = __builtin_ctz(mask);
        sum[mask] = sum[mask ^ (1 << low)] + debts[low];
        for (int i = 0; i < m; i++) if ((mask >> i) & 1) groups[mask] = max(groups[mask], groups[mask ^ (1 << i)]);
        if (sum[mask] == 0) groups[mask]++;
    }
    return m - groups[full];
}
