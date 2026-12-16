int solve(vector<int>& nums) {
    int last = nums.back();
    int lo = 0, hi = (int)nums.size() - 1;
    while (lo < hi) {
        int mid = lo + (hi - lo) / 2;
        if (nums[mid] > last) lo = mid + 1;
        else hi = mid;
    }
    return lo;
}
