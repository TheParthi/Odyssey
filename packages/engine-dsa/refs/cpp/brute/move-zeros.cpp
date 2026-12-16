vector<int> solve(vector<int>& nums) {
    vector<int> temp;
    for (int x : nums) if (x != 0) temp.push_back(x);
    for (size_t i = 0; i < nums.size(); i++) nums[i] = i < temp.size() ? temp[i] : 0;
    return nums;
}
