int solve(vector<int>& heights) {
    int n = heights.size();
    vector<int> left(n, -1), right(n, n), st;
    for (int i = 0; i < n; i++) {
        while (!st.empty() && heights[st.back()] >= heights[i]) st.pop_back();
        if (!st.empty()) left[i] = st.back();
        st.push_back(i);
    }
    st.clear();
    for (int i = n - 1; i >= 0; i--) {
        while (!st.empty() && heights[st.back()] >= heights[i]) st.pop_back();
        if (!st.empty()) right[i] = st.back();
        st.push_back(i);
    }
    long long best = 0;
    for (int i = 0; i < n; i++) best = max(best, (long long)heights[i] * (right[i] - left[i] - 1));
    return (int)best;
}
