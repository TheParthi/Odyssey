vector<vector<int>> solve(vector<int>& queries) {
    vector<vector<int>> out;
    for (int q : queries) {
        vector<int> f;
        int x = q;
        for (int d = 2; (long long)d * d <= x; d++) {
            while (x % d == 0) {
                f.push_back(d);
                x /= d;
            }
        }
        if (x > 1) f.push_back(x);
        out.push_back(f);
    }
    return out;
}
