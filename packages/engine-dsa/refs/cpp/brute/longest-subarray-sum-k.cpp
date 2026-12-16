int solve(vector<int>& nums, int k) {
    int best = 0, n = nums.size();
    for (int i = 0; i < n; i++)
        for (int j = i; j < n; j++) {
            long long sum = 0;
            for (int x = i; x <= j; x++) sum += nums[x];
            if (sum == k) best = max(best, j - i + 1);
        }
    return best;
}
