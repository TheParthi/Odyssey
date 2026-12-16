string solve(vector<vector<int>>& matrix) {
    string out;
    for (size_t r = 0; r < matrix.size(); r++) {
        if (r > 0) out += '\n';
        for (size_t c = 0; c < matrix[r].size(); c++) {
            if (c > 0) out += ' ';
            out += to_string(matrix[r][c]);
        }
    }
    return out;
}
