int solve(vector<string>& picture, int target) {
    int count = 0;
    for (size_t r = 0; r < picture.size(); r++) {
        for (size_t c = 0; c < picture[r].size(); c++) {
            if (picture[r][c] != 'B') {
                continue;
            }
            int inRow = std::count(picture[r].begin(), picture[r].end(), 'B');
            vector<string> rowsWithB;
            for (auto& row : picture) {
                if (row[c] == 'B') {
                    rowsWithB.push_back(row);
                }
            }
            if (inRow != target || (int)rowsWithB.size() != target) {
                continue;
            }
            bool same = true;
            for (auto& row : rowsWithB) {
                if (row != picture[r]) {
                    same = false;
                    break;
                }
            }
            if (same) {
                count++;
            }
        }
    }
    return count;
}
