vector<vector<int>> solve(vector<int>& roll, vector<int>& marks) {
    vector<vector<int>> table;
    for (size_t i = 0; i < roll.size(); i++) {
        size_t j = table.size();
        while (j > 0 && table[j - 1][0] > roll[i]) j--;
        table.insert(table.begin() + j, vector<int>{ roll[i], marks[i] });
    }
    return table;
}
