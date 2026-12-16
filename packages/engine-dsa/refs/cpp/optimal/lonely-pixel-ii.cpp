int solve(vector<string>& picture, int target) {
    unordered_map<string, int> rowCount;
    for (auto& row : picture) rowCount[row]++;
    vector<int> colB(picture[0].size());
    for (auto& row : picture) for (size_t c = 0; c < row.size(); c++) if (row[c] == 'B') colB[c]++;
    int count = 0;
    for (auto& [row, times] : rowCount) {
        int b = count_if(row.begin(), row.end(), [](char ch) { return ch == 'B'; });
        if (times != target || b != target) continue;
        for (size_t c = 0; c < row.size(); c++) if (row[c] == 'B' && colB[c] == target) count += target;
    }
    return count;
}
