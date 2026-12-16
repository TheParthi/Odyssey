vector<vector<int>> solve(vector<vector<int>>& heights) {
    int rows = heights.size();
    int cols = heights[0].size();
    vector<vector<int>> answer(rows, vector<int>(cols, 0));
    for (int r = 0; r < rows; r++) {
        for (int c = 0; c < cols; c++) {
            int h = heights[r][c];
            int block = 0;
            for (int k = c + 1; k < cols; k++) {
                if (block < h && block < heights[r][k]) answer[r][c]++;
                block = max(block, heights[r][k]);
            }
            block = 0;
            for (int k = r + 1; k < rows; k++) {
                if (block < h && block < heights[k][c]) answer[r][c]++;
                block = max(block, heights[k][c]);
            }
        }
    }
    return answer;
}
