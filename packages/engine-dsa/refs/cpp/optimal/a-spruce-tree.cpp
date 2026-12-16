string solve(int n, vector<int>& p) {
    vector<int> kids(n + 1, 0), leafKids(n + 1, 0);
    for (int c = 2; c <= n; c++) kids[p[c - 2]]++;
    for (int c = 2; c <= n; c++) if (kids[c] == 0) leafKids[p[c - 2]]++;
    for (int v = 1; v <= n; v++) if (kids[v] > 0 && leafKids[v] < 3) return "No";
    return "Yes";
}
