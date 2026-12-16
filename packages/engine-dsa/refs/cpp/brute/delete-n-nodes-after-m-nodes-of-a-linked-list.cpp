vector<int> solve(vector<int>& values, int m, int n) {
    vector<int> kept;
    int pos = 0;
    for (int v : values) {
        if (pos % (m + n) < m) kept.push_back(v);
        pos++;
    }
    vector<int> out;
    for (int v : kept) out.push_back(v);
    return out;
}
