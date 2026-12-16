bool solve(vector<int>& nums) {
    vector<int> st;
    bool has = false;
    int third = 0;
    for (int i = (int)nums.size() - 1; i >= 0; i--) {
        if (has && nums[i] < third) return true;
        while (!st.empty() && st.back() < nums[i]) { third = st.back(); st.pop_back(); has = true; }
        st.push_back(nums[i]);
    }
    return false;
}
