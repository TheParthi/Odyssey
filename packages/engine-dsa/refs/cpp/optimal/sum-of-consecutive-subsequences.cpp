int solve(vector<int>& nums) {
    const long long MOD = 1000000007LL;
    unordered_map<int, long long> uc, us, dc, ds;
    long long total = 0;
    for (int x : nums) {
        long long c = (uc[x - 1] + 1) % MOD;
        long long s = (us[x - 1] + (long long)x * c) % MOD;
        uc[x] = (uc[x] + c) % MOD;
        us[x] = (us[x] + s) % MOD;
        total = (total + s) % MOD;
        c = (dc[x + 1] + 1) % MOD;
        s = (ds[x + 1] + (long long)x * c) % MOD;
        dc[x] = (dc[x] + c) % MOD;
        ds[x] = (ds[x] + s) % MOD;
        total = ((total + s - x) % MOD + MOD) % MOD;
    }
    return (int)total;
}
