vector<int> solve(vector<int>& nums) {
    vector<int> out;
    for (int i = (int)nums.size() - 1; i >= 0; i--) out.push_back(nums[i]);
    return out;
}
