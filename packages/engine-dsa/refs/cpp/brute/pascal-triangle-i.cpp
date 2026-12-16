int solve(int r, int c) {
    vector<long long> row{1};
    for (int i = 2; i <= r; i++) {
        vector<long long> next{1};
        for (int j = 1; j < i - 1; j++) next.push_back(row[j - 1] + row[j]);
        next.push_back(1);
        row = next;
    }
    return (int)row[c - 1];
}
