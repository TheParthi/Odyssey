long long solve(vector<int>& nums, int k) {
    long long best = 0;
    int n = nums.size();
    for (int i = 0; i <= k; i++)
        for (int j = k; j < n; j++) {
            long long low = nums[i];
            for (int t = i + 1; t <= j; t++) if (nums[t] < low) low = nums[t];
            best = max(best, low * (j - i + 1));
        }
    return best;
}
