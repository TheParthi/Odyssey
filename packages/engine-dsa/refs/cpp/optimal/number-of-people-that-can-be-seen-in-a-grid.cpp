vector<vector<int>> solve(vector<vector<int>>& heights) {
    int rows = heights.size(), cols = heights[0].size();
    vector<vector<int>> ans(rows, vector<int>(cols, 0));
    vector<int> st;
    for (int r = 0; r < rows; r++) {
        st.clear();
        for (int c = cols - 1; c >= 0; c--) {
            int h = heights[r][c];
            while (!st.empty() && st.back() < h) { st.pop_back(); ans[r][c]++; }
            if (!st.empty()) ans[r][c]++;
            while (!st.empty() && st.back() == h) st.pop_back();
            st.push_back(h);
        }
    }
    for (int c = 0; c < cols; c++) {
        st.clear();
        for (int r = rows - 1; r >= 0; r--) {
            int h = heights[r][c];
            while (!st.empty() && st.back() < h) { st.pop_back(); ans[r][c]++; }
            if (!st.empty()) ans[r][c]++;
            while (!st.empty() && st.back() == h) st.pop_back();
            st.push_back(h);
        }
    }
    return ans;
}
