vector<int> solve(vector<int>& colors, vector<vector<int>>& queries) {
    int n = colors.size();
    vector<vector<int>> near(4, vector<int>(n, -1));
    int last[4] = {-1, -1, -1, -1}, nxt[4] = {-1, -1, -1, -1};
    for (int i = 0; i < n; i++) {
        last[colors[i]] = i;
        for (int c = 1; c <= 3; c++) near[c][i] = last[c] == -1 ? -1 : i - last[c];
    }
    for (int i = n - 1; i >= 0; i--) {
        nxt[colors[i]] = i;
        for (int c = 1; c <= 3; c++)
            if (nxt[c] != -1 && (near[c][i] == -1 || nxt[c] - i < near[c][i])) near[c][i] = nxt[c] - i;
    }
    vector<int> ans;
    for (auto& q : queries) ans.push_back(near[q[1]][q[0]]);
    return ans;
}
