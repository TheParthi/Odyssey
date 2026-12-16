vector<int> solve(vector<int>& nums) {
    int n = nums.size();
    vector<int> ans(n, -1), stack;
    for (int i = n - 1; i >= 0; i--) {
        while (!stack.empty() && stack.back() >= nums[i]) stack.pop_back();
        if (!stack.empty()) ans[i] = stack.back();
        stack.push_back(nums[i]);
    }
    return ans;
}
