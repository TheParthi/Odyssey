vector<int> solve(vector<int>& nums) {
    int lo = 0, hi = (int)nums.size() - 1;
    while (lo < hi) { swap(nums[lo], nums[hi]); lo++; hi--; }
    return nums;
}
