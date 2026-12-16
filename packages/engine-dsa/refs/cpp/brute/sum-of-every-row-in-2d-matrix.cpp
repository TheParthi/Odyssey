vector<int> solve(vector<vector<int>>& matrix) {
    vector<int> sums;
    for (size_t target = 0; target < matrix.size(); target++) {
        int total = 0;
        for (size_t r = 0; r < matrix.size(); r++)
            for (size_t c = 0; c < matrix[r].size(); c++)
                if (r == target) total += matrix[r][c];
        sums.push_back(total);
    }
    return sums;
}
