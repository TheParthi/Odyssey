int solve(vector<int>& nums) {
    const long long MOD = 1000000007LL;
    int n = nums.size();
    vector<long long> upCount(n, 0), upSum(n, 0), downCount(n, 0), downSum(n, 0);
    long long total = 0;
    for (int i = 0; i < n; i++) {
        upCount[i] = 1; downCount[i] = 1;
        for (int j = 0; j < i; j++) {
            if (nums[j] == nums[i] - 1) { upCount[i] = (upCount[i] + upCount[j]) % MOD; upSum[i] = (upSum[i] + upSum[j]) % MOD; }
            if (nums[j] == nums[i] + 1) { downCount[i] = (downCount[i] + downCount[j]) % MOD; downSum[i] = (downSum[i] + downSum[j]) % MOD; }
        }
        upSum[i] = (upSum[i] + (long long)nums[i] * upCount[i]) % MOD;
        downSum[i] = (downSum[i] + (long long)nums[i] * downCount[i]) % MOD;
        total = ((total + upSum[i] + downSum[i] - nums[i]) % MOD + MOD) % MOD;
    }
    return (int)total;
}
