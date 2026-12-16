vector<int> solve(vector<int>& nums, int k) {
    for (int r = 0; r < k && !nums.empty(); r++) nums.pop_back();
    return nums;
}
