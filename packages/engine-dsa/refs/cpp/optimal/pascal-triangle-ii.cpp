vector<int> solve(int r) {
    vector<int> row = {1};
    long long val = 1;
    for (int j = 1; j < r; j++) {
        val = val * (r - j) / j;
        row.push_back((int)val);
    }
    return row;
}
