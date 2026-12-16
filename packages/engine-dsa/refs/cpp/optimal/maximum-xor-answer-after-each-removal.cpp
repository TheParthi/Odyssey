vector<int> solve(vector<int>& nums, int maximumBit) {
    int mask = (1 << maximumBit) - 1, x = 0, n = nums.size();
    for (int v : nums) x ^= v;
    vector<int> ans;
    for (int q = 0; q < n; q++) { ans.push_back(x ^ mask); x ^= nums[n - 1 - q]; }
    return ans;
}
