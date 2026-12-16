vector<int> solve(vector<int>& nums) {
    vector<int> twice;
    for (size_t j = 0; j < nums.size(); j++) {
        int v = abs(nums[j]);
        if (nums[v - 1] < 0) twice.push_back(v);
        else nums[v - 1] = -nums[v - 1];
    }
    return twice;
}
