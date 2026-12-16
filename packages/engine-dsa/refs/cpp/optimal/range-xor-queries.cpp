vector<int> solve(vector<int>& nums, vector<vector<int>>& queries) {
    vector<int> px(nums.size() + 1, 0);
    for (size_t i = 0; i < nums.size(); i++) px[i + 1] = px[i] ^ nums[i];
    vector<int> ans;
    for (auto& q : queries) ans.push_back(px[q[1]] ^ px[q[0] - 1]);
    return ans;
}
