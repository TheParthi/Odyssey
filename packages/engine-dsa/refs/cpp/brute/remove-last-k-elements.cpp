vector<int> solve(vector<int>& nums, int k) {
    vector<int> out;
    int keep = (int)nums.size() - k;
    for (int i = 0; i < keep; i++) out.push_back(nums[i]);
    return out;
}
