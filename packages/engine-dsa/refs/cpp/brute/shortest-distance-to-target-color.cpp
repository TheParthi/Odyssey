vector<int> solve(vector<int>& colors, vector<vector<int>>& queries) {
    vector<int> ans;
    int n = (int) colors.size();
    for (const vector<int>& query : queries) {
        int i = query[0];
        int c = query[1];
        int best = -1;
        for (int j = 0; j < n; j++) {
            if (colors[j] == c && (best == -1 || abs(i - j) < best)) {
                best = abs(i - j);
            }
        }
        ans.push_back(best);
    }
    return ans;
}
