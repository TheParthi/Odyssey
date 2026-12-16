vector<int> solve(vector<vector<int>>& matrix) {
    vector<int> sums(matrix.size(), 0);
    for (size_t r = 0; r < matrix.size(); r++) for (int v : matrix[r]) sums[r] += v;
    return sums;
}
