bool solve(vector<string>& words) {
    int size = (int)words.size();
    for (auto& w : words) size = max(size, (int)w.size());
    vector<string> grid(size, string(size, '.'));
    for (int r = 0; r < size; r++) {
        string row = r < (int)words.size() ? words[r] : string("");
        for (int c = 0; c < (int)row.size(); c++) grid[r][c] = row[c];
    }
    for (int r = 0; r < size; r++)
        for (int c = r + 1; c < size; c++)
            if (grid[r][c] != grid[c][r]) return false;
    return true;
}
