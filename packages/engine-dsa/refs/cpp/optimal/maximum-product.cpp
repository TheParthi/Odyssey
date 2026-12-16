int solve(vector<int>& nums) {
    long long hi[6], lo[6];
    bool has[6] = {true, false, false, false, false, false};
    hi[0] = lo[0] = 1;
    for (int x : nums) {
        for (int c = 5; c >= 1; c--) {
            if (!has[c - 1]) continue;
            long long a = hi[c - 1] * x, b = lo[c - 1] * x;
            if (!has[c]) { hi[c] = max(a, b); lo[c] = min(a, b); has[c] = true; }
            else { hi[c] = max(hi[c], max(a, b)); lo[c] = min(lo[c], min(a, b)); }
        }
    }
    return (int)hi[5];
}
