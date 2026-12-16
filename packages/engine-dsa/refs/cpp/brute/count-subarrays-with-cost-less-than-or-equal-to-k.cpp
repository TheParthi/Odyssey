int solve(vector<int>& nums, long long k) {
    int n = nums.size(), count = 0;
    for (int l = 0; l < n; l++) {
        int hi = nums[l], lo = nums[l];
        for (int r = l; r < n; r++) {
            hi = max(hi, nums[r]);
            lo = min(lo, nums[r]);
            if ((long long)(hi - lo) * (r - l + 1) <= k) count++;
        }
    }
    return count;
}
