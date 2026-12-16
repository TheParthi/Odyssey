int solve(vector<int>& cost, vector<vector<int>>& discount, int k) {
    vector<int> all = cost;
    sort(all.begin(), all.end());
    vector<int> b(all.begin(), all.begin() + k);
    int full = 1 << k;
    vector<long long> save(full, 0);
    for (int mask = 1; mask < full; mask++) {
        int low = 0;
        while (!((mask >> low) & 1)) low++;
        save[mask] = save[mask ^ (1 << low)];
        for (int sub = mask; sub > 0; sub = (sub - 1) & mask) {
            if (((sub >> low) & 1) == 0) continue;
            vector<int> idx;
            for (int t = 0; t < k; t++) if ((sub >> t) & 1) idx.push_back(t);
            for (auto& d : discount) if (d[0] == (int)idx.size()) save[mask] = max(save[mask], save[mask ^ sub] + b[idx[d[1] - 1]]);
        }
    }
    long long total = 0;
    for (int x : b) total += x;
    return (int)(total - save[full - 1]);
}
