static void extendCSB(vector<int>& a, int j, int dir, long long sum, long long& total) {
    const long long MOD = 1000000007LL;
    total = (total + sum) % MOD;
    for (int t = j + 1; t < (int)a.size(); t++) {
        int step = a[t] - a[j];
        if ((dir != 0 && step == dir) || (dir == 0 && (step == 1 || step == -1))) extendCSB(a, t, step, sum + a[t], total);
    }
}

int solve(vector<int>& nums) {
    const long long MOD = 1000000007LL;
    long long total = 0;
    for (int s = 0; s < (int)nums.size(); s++) extendCSB(nums, s, 0, nums[s], total);
    return (int)(((total % MOD) + MOD) % MOD);
}
