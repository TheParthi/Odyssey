int solve(vector<int>& nums, int k) {
    int n = nums.size(), count = 0;
    for (int mask = 1; mask < (1 << n); mask++) {
        long long sum = 0;
        for (int i = 0; i < n; i++) if (mask & (1 << i)) sum += nums[i];
        if (sum == k) count++;
    }
    return count;
}
