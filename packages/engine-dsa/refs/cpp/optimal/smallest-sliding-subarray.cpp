vector<int> solve(vector<int>& nums, int k) {
    vector<int> out, st;
    for (int s = 0; s + k <= (int)nums.size(); s++) {
        int left = s + k, right = s - 1;
        st.clear();
        for (int i = s; i < s + k; i++) {
            while (!st.empty() && nums[st.back()] > nums[i]) { left = min(left, st.back()); st.pop_back(); }
            st.push_back(i);
        }
        st.clear();
        for (int i = s + k - 1; i >= s; i--) {
            while (!st.empty() && nums[st.back()] < nums[i]) { right = max(right, st.back()); st.pop_back(); }
            st.push_back(i);
        }
        out.push_back(right > left ? right - left + 1 : 0);
    }
    return out;
}
