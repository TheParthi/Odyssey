bool solve(vector<int>& nums) {
    for (size_t i = 0; i < nums.size(); i++)
        for (size_t j = i + 1; j < nums.size(); j++)
            if (nums[j] < nums[i]) return false;
    return true;
}
