vector<int> solve(vector<int>& arr) {
    int n = arr.size();
    vector<int> left(n, -1), right(n, n), st;
    for (int i = 0; i < n; i++) {
        while (!st.empty() && arr[st.back()] >= arr[i]) st.pop_back();
        if (!st.empty()) left[i] = st.back();
        st.push_back(i);
    }
    st.clear();
    for (int i = n - 1; i >= 0; i--) {
        while (!st.empty() && arr[st.back()] >= arr[i]) st.pop_back();
        if (!st.empty()) right[i] = st.back();
        st.push_back(i);
    }
    vector<int> ans(n + 1, 0);
    for (int i = 0; i < n; i++) {
        int len = right[i] - left[i] - 1;
        ans[len] = max(ans[len], arr[i]);
    }
    for (int len = n - 1; len >= 1; len--) ans[len] = max(ans[len], ans[len + 1]);
    return vector<int>(ans.begin() + 1, ans.end());
}
