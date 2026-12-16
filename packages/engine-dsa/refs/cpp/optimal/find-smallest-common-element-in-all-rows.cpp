int solve(vector<vector<int>>& mat) {
    unordered_map<int, int> count;
    for (size_t c = 0; c < mat[0].size(); c++) {
        for (size_t r = 0; r < mat.size(); r++) {
            int x = mat[r][c];
            if (++count[x] == (int)mat.size()) return x;
        }
    }
    return -1;
}
