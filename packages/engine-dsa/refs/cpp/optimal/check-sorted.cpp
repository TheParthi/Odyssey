bool solve(vector<int>& nums) {
    for (int i = 1; i < (int)nums.size(); i++) if (nums[i] < nums[i - 1]) return false;
    return true;
}
