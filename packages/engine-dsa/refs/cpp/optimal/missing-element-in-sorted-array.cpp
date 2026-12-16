int solve(vector<int>& nums, int k) {
    int lo = 0, hi = (int)nums.size() - 1;
    while (lo < hi) {
        int mid = (lo + hi + 1) / 2;
        long long missing = (long long)nums[mid] - nums[0] - mid;
        if (missing < k) lo = mid; else hi = mid - 1;
    }
    return (int)((long long)nums[lo] + k - ((long long)nums[lo] - nums[0] - lo));
}
