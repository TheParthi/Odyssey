vector<int> solve(vector<int>& asteroids) {
    vector<int> row(asteroids);
    bool changed = true;
    while (changed) {
        changed = false;
        for (size_t i = 0; i + 1 < row.size(); i++) {
            if (row[i] > 0 && row[i + 1] < 0) {
                long long diff = (long long)row[i] + row[i + 1];
                if (diff > 0) row.erase(row.begin() + i + 1);
                else if (diff < 0) row.erase(row.begin() + i);
                else row.erase(row.begin() + i, row.begin() + i + 2);
                changed = true;
                break;
            }
        }
    }
    return row;
}
