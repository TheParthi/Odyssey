vector<int> solve(vector<string>& forest, vector<vector<int>>& queries) {
    vector<int> out;
    for (auto& x : queries) {
        int count = 0;
        for (int r = x[0]; r <= x[2]; r++)
            for (int c = x[1]; c <= x[3]; c++) if (forest[r - 1][c - 1] == '*') count++;
        out.push_back(count);
    }
    return out;
}
