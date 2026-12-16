int solve(vector<int>& nums) {
    int n = nums.size(), count = 0;
    vector<int> st;
    for (int i = n - 1; i >= 0; i--) {
        while (!st.empty() && nums[st.back()] >= nums[i]) st.pop_back();
        count += (st.empty() ? n : st.back()) - i;
        st.push_back(i);
    }
    return count;
}
