vector<int> solve(vector<int>& nums) {
    int n = nums.size();
    vector<int> ans(n, -1), stack;
    for (int i = 2 * n - 1; i >= 0; i--) {
        int x = nums[i % n];
        while (!stack.empty() && stack.back() <= x) stack.pop_back();
        if (i < n && !stack.empty()) ans[i] = stack.back();
        stack.push_back(x);
    }
    return ans;
}
