int solve(vector<int>& jobs, int k) {
    int n = jobs.size(), full = (1 << n) - 1;
    vector<int> sum(full + 1, 0);
    for (int mask = 1; mask <= full; mask++) {
        int low = mask & -mask;
        sum[mask] = sum[mask ^ low] + jobs[__builtin_ctz(low)];
    }
    vector<int> prev = sum;
    for (int w = 2; w <= k; w++) {
        vector<int> cur(full + 1, 0);
        for (int mask = 1; mask <= full; mask++) {
            cur[mask] = prev[mask];
            for (int sub = mask; sub > 0; sub = (sub - 1) & mask) {
                int cand = max(prev[mask ^ sub], sum[sub]);
                if (cand < cur[mask]) cur[mask] = cand;
            }
        }
        prev = cur;
    }
    return prev[full];
}
