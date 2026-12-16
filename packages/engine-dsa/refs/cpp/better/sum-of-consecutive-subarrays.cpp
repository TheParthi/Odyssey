int solve(vector<int>& nums) {
    const long long MOD = 1000000007LL;
    long long total = 0;
    int n = nums.size();
    for (int i = 0; i < n; i++) {
        long long sum = nums[i];
        total = (total + sum) % MOD;
        int step = 0;
        for (int j = i + 1; j < n; j++) {
            if (step == 0) step = nums[j] - nums[j - 1];
            if (nums[j] - nums[j - 1] != step || (step != 1 && step != -1)) break;
            sum += nums[j];
            total = (total + sum) % MOD;
        }
    }
    return (int)total;
}
