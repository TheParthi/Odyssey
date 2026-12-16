bool solve(string& s) {
    vector<int> runs;
    int cur = 0;
    for (char ch : s) {
        if (ch == '-') {
            runs.push_back(cur);
            cur = 0;
        } else cur++;
    }
    runs.push_back(cur);
    int top = *max_element(runs.begin(), runs.end());
    vector<int> g(top + 1, 0);
    for (int len = 2; len <= top; len++) {
        set<int> seen;
        for (int a = 0; a + 2 <= len; a++) seen.insert(g[a] ^ g[len - 2 - a]);
        int m = 0;
        while (seen.count(m)) m++;
        g[len] = m;
    }
    int total = 0;
    for (int r : runs) total ^= g[r];
    return total != 0;
}
