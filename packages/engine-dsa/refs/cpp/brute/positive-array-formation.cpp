int solve(vector<int>& nums) {
    int ops = 0, start = 0, n = nums.size();
    for (int i = 2; i < n; i++) {
        long long sum = (long long)nums[i] + nums[i - 1];
        int j;
        for (j = i - 2; j >= start; j--) { sum += nums[j]; if (sum <= 0) break; }
        if (j >= start) { ops++; start = i + 1; }
    }
    return ops;
}
