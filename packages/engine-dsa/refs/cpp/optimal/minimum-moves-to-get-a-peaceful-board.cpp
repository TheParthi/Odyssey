int solve(vector<vector<int>>& rooks) {
    int n = rooks.size();
    vector<int> rows(n), cols(n);
    for (int i = 0; i < n; i++) { rows[i] = rooks[i][0]; cols[i] = rooks[i][1]; }
    sort(rows.begin(), rows.end());
    sort(cols.begin(), cols.end());
    int moves = 0;
    for (int i = 0; i < n; i++) moves += abs(rows[i] - i) + abs(cols[i] - i);
    return moves;
}
