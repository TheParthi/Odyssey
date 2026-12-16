int solve(vector<int>& a, string& s) {
    int n = s.size();
    vector<int> bal(n + 1, 0);
    for (int v = 1; v <= n; v++) bal[v] = s[v - 1] == 'W' ? 1 : -1;
    int count = 0;
    for (int v = n; v >= 1; v--) {
        if (bal[v] == 0) count++;
        if (v > 1) bal[a[v - 2]] += bal[v];
    }
    return count;
}
