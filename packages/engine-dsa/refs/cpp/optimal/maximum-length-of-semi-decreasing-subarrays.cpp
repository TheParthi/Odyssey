int solve(vector<int>& nums) {
    int n = nums.size(), best = 0;
    vector<int> st;
    for (int i = 0; i < n; i++) if (st.empty() || nums[i] > nums[st.back()]) st.push_back(i);
    for (int j = n - 1; j >= 0; j--)
        while (!st.empty() && nums[st.back()] > nums[j]) { best = max(best, j - st.back() + 1); st.pop_back(); }
    return best;
}
