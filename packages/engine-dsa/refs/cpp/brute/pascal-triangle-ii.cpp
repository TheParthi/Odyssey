vector<int> solve(int r) {
    vector<int> row;
    for (int j = 0; j < r; j++) {
        long long val = 1;
        for (int i = 0; i < j; i++) val = val * (r - 1 - i) / (i + 1);
        row.push_back((int)val);
    }
    return row;
}
