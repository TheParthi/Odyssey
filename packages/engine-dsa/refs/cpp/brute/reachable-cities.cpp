vector<int> solve(int n, int start, vector<vector<int>>& edges) {
    vector<bool> seen(n, false);
    seen[start] = true;
    bool changed = true;
    while (changed) {
        changed = false;
        for (auto& e : edges) {
            if (seen[e[0]] && !seen[e[1]]) {
                seen[e[1]] = true;
                changed = true;
            }
        }
    }
    vector<int> result;
    for (int c = 0; c < n; c++) if (seen[c]) result.push_back(c);
    return result;
}
