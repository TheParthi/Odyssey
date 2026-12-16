bool solve(vector<int>& nums, int target) {
    int lo = lower_bound(nums.begin(), nums.end(), target) - nums.begin();
    int last = lo + (int)nums.size() / 2;
    return last < (int)nums.size() && nums[last] == target;
}
