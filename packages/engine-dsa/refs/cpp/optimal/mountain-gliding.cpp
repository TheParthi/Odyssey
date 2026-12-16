int solve(vector<int>& heights) {
    int n = heights.size();
    vector<vector<int>> kids(n);
    vector<int> st;
    for (int i = 0; i < n; i++) {
        while (!st.empty() && heights[st.back()] < heights[i]) { kids[i].push_back(st.back()); st.pop_back(); }
        st.push_back(i);
    }
    st.clear();
    for (int i = n - 1; i >= 0; i--) {
        while (!st.empty() && heights[st.back()] < heights[i]) { kids[i].push_back(st.back()); st.pop_back(); }
        st.push_back(i);
    }
    vector<int> dp(n, 0);
    int answer = 0;
    vector<pair<int, int>> work;
    for (int root = 0; root < n; root++) {
        if (dp[root] == 0) {
            work.push_back({root, 0});
            while (!work.empty()) {
                auto [i, idx] = work.back();
                work.pop_back();
                if (idx < (int)kids[i].size()) {
                    work.push_back({i, idx + 1});
                    int j = kids[i][idx];
                    if (dp[j] == 0) work.push_back({j, 0});
                } else {
                    int best = 0;
                    for (int j : kids[i]) best = max(best, dp[j]);
                    dp[i] = best + 1;
                }
            }
        }
        answer = max(answer, dp[root]);
    }
    return answer;
}
