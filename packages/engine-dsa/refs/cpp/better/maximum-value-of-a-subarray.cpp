long long solve(vector<int>& nums, int k) {
    long long best = 0, leftMin = nums[k];
    int n = nums.size();
    for (int i = k; i >= 0; i--) {
        leftMin = min(leftMin, (long long)nums[i]);
        long long low = leftMin;
        for (int j = k; j < n; j++) { low = min(low, (long long)nums[j]); best = max(best, low * (j - i + 1)); }
    }
    return best;
}
