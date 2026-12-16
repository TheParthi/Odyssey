vector<int> solve(vector<int>& nums, int target) {
    for (int j = 1; j < (int)nums.size(); j++)
        for (int i = 0; i < j; i++)
            if (nums[i] + nums[j] == target) return {i, j};
    return {};
}
