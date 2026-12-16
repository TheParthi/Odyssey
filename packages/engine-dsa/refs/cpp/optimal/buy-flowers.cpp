int solve(vector<int>& cost, vector<vector<int>>& discount, int k) {
    vector<int> all = cost;
    sort(all.begin(), all.end());
    long long total = 0;
    for (int i = 0; i < k; i++) total += all[i];
    map<pair<long long, long long>, long long> dp;
    dp[{0, 0}] = 0;
    for (int i = k - 1; i >= 0; i--) {
        map<pair<long long, long long>, long long> next;
        auto put = [&](long long s, long long p, long long v) {
            auto it = next.find({s, p});
            if (it == next.end() || it->second < v) next[{s, p}] = v;
        };
        for (auto& [key, val] : dp) {
            long long s = key.first, p = key.second;
            put(s + 1, p, val);
            if (p > 0) put(s, p - 1, val);
            for (auto& d : discount) {
                long long x = d[0], y = d[1];
                if (s >= x - y) put(s - (x - y), p + y - 1, val + all[i]);
            }
        }
        dp.swap(next);
    }
    long long best = 0;
    for (auto& [key, val] : dp) if (key.second == 0 && val > best) best = val;
    return (int)(total - best);
}
