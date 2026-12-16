vector<int> solve(vector<int>& nums) {
    vector<long long> st;
    for (int v : nums) {
        st.push_back(v);
        while (st.size() >= 2 && st[st.size() - 1] == st[st.size() - 2]) {
            long long t = st.back();
            st.pop_back();
            st.back() += t;
        }
    }
    return vector<int>(st.begin(), st.end());
}
