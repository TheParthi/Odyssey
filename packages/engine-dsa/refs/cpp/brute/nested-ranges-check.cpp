vector<vector<int>> solve(vector<vector<int>>& ranges) {
    int n = ranges.size();
    vector<int> contains(n, 0), inside(n, 0);
    for (int i = 0; i < n; i++) {
        for (int j = 0; j < n; j++) {
            if (i != j && ranges[i][0] <= ranges[j][0] && ranges[j][1] <= ranges[i][1]) {
                contains[i] = 1;
                inside[j] = 1;
            }
        }
    }
    return {contains, inside};
}
