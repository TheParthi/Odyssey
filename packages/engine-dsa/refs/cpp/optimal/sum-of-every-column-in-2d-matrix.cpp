vector<int> solve(vector<vector<int>>& matrix) {
    vector<int> sums(matrix[0].size(), 0);
    for (auto& row : matrix) for (size_t c = 0; c < row.size(); c++) sums[c] += row[c];
    return sums;
}
