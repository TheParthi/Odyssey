vector<int> solve(int rows, int cols, vector<vector<int>>& ops) {
    vector<vector<int>> grid(rows, vector<int>(cols, 0));
    int dirs[4][2] = {{1, 0}, {-1, 0}, {0, 1}, {0, -1}};
    vector<int> answer;
    for (auto& op : ops) {
        grid[op[0]][op[1]] = 1;
        vector<vector<bool>> seen(rows, vector<bool>(cols, false));
        int count = 0;
        for (int i = 0; i < rows; i++) {
            for (int j = 0; j < cols; j++) {
                if (grid[i][j] == 0 || seen[i][j]) continue;
                count++;
                seen[i][j] = true;
                vector<pair<int, int>> st{{i, j}};
                while (!st.empty()) {
                    auto [y, x] = st.back();
                    st.pop_back();
                    for (auto& d : dirs) {
                        int ny = y + d[0], nx = x + d[1];
                        if (ny < 0 || ny >= rows || nx < 0 || nx >= cols || grid[ny][nx] != 1 || seen[ny][nx]) continue;
                        seen[ny][nx] = true;
                        st.push_back({ny, nx});
                    }
                }
            }
        }
        answer.push_back(count);
    }
    return answer;
}
