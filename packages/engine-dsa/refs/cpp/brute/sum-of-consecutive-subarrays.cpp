int solve(vector<int>& nums) {
    const long long MOD = 1000000007LL;
    long long total = 0;
    int n = nums.size();
    for (int i = 0; i < n; i++)
        for (int j = i; j < n; j++) {
            int step = j > i ? nums[i + 1] - nums[i] : 1;
            bool ok = step == 1 || step == -1;
            long long sum = nums[i];
            for (int k = i + 1; k <= j; k++) { if (nums[k] - nums[k - 1] != step) ok = false; sum += nums[k]; }
            if (ok) total = (total + sum) % MOD;
        }
    return (int)total;
}
