int solve(vector<int>& greed, vector<int>& cookies) {
    vector<int> g = greed, c = cookies;
    sort(g.begin(), g.end());
    sort(c.begin(), c.end());
    int child = 0;
    for (int k = 0; k < (int)c.size(); k++) if (child < (int)g.size() && c[k] >= g[child]) child++;
    return child;
}
