vector<int> solve(vector<int>& nums) {
    if (nums.empty()) return nums;
    int k = 1;
    for (int i = 1; i < (int)nums.size(); i++)
        if (nums[i] != nums[k - 1]) nums[k++] = nums[i];
    return vector<int>(nums.begin(), nums.begin() + k);
}
