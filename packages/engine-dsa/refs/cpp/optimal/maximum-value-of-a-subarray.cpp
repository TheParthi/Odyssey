long long solve(vector<int>& nums, int k) {
    int n = nums.size(), lo = k, hi = k;
    long long low = nums[k], best = nums[k];
    while (lo > 0 || hi < n - 1) {
        if (lo == 0) hi++;
        else if (hi == n - 1) lo--;
        else if (nums[lo - 1] >= nums[hi + 1]) lo--;
        else hi++;
        low = min(low, (long long)min(nums[lo], nums[hi]));
        best = max(best, low * (hi - lo + 1));
    }
    return best;
}
