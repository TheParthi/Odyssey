vector<int> solve(string& s) {
    vector<int> good;
    int n = (int) s.size();
    for (int i = 0; i < n; i++) {
        string t = to_string(i);
        int m = (int) t.size();
        for (int st = 0; st + m <= n; st++) {
            if (s.compare(st, m, t) == 0 && st + m - 1 == i) good.push_back(i);
        }
    }
    return good;
}
