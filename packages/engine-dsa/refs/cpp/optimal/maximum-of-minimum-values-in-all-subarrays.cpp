vector<int> solve(vector<int>& nums) {
    int n = nums.size();
    vector<int> ans(n, -1), st;
    for (int i = 0; i <= n; i++) {
        while (!st.empty() && (i == n || nums[i] <= nums[st.back()])) {
            int top = st.back(); st.pop_back();
            int left = st.empty() ? -1 : st.back();
            int span = i - left - 1;
            ans[span - 1] = max(ans[span - 1], nums[top]);
        }
        if (i < n) st.push_back(i);
    }
    for (int k = n - 2; k >= 0; k--) ans[k] = max(ans[k], ans[k + 1]);
    return ans;
}
