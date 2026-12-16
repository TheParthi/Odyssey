vector<vector<int>> solve(vector<int>& queries) {
    vector<vector<int>> out;
    for (int n : queries) {
        int calls = n <= 1 ? 1 : 2 * n - 1;
        int depth = 1, len = n;
        while (len > 1) { len = len - len / 2; depth++; }
        out.push_back({calls, depth});
    }
    return out;
}
