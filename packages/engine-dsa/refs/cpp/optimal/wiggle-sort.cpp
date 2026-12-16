vector<int> solve(vector<int>& nums) {
    for (int i = 1; i < (int)nums.size(); i++)
        if ((i % 2 == 1 && nums[i] < nums[i - 1]) || (i % 2 == 0 && nums[i] > nums[i - 1])) swap(nums[i], nums[i - 1]);
    return nums;
}
