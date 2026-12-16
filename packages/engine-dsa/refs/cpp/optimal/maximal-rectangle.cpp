int solve(vector<vector<int>>& grid) {
    int cols = grid[0].size(), best = 0;
    vector<int> heights(cols, 0), st;
    for (auto& row : grid) {
        for (int c = 0; c < cols; c++) heights[c] = row[c] == 1 ? heights[c] + 1 : 0;
        st.clear();
        for (int i = 0; i <= cols; i++) {
            int h = i == cols ? 0 : heights[i];
            while (!st.empty() && heights[st.back()] >= h) {
                int t = st.back();
                st.pop_back();
                int left = st.empty() ? -1 : st.back();
                best = max(best, heights[t] * (i - left - 1));
            }
            st.push_back(i);
        }
    }
    return best;
}
