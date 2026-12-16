int solve(vector<int>& nums, int limit) {
    int best = 0;
    for (int i = 0; i < (int)nums.size(); i++) {
        int low = nums[i], high = nums[i];
        for (int j = i; j < (int)nums.size(); j++) {
            low = min(low, nums[j]);
            high = max(high, nums[j]);
            if (high - low > limit) break;
            best = max(best, j - i + 1);
        }
    }
    return best;
}
