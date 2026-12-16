static int firstAtLeast(const vector<int>& nums, long long x) {
    int lo = 0, hi = nums.size();
    while (lo < hi) {
        int mid = lo + (hi - lo) / 2;
        if (nums[mid] < x) lo = mid + 1;
        else hi = mid;
    }
    return lo;
}

int solve(vector<int>& nums, int target) {
    return firstAtLeast(nums, (long long)target + 1) - firstAtLeast(nums, target);
}
