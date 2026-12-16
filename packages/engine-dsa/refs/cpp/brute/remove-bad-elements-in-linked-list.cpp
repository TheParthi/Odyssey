vector<int> solve(vector<int>& values, int val) {
    vector<int> kept;
    for (int v : values) {
        if (v != val) kept.push_back(v);
    }
    vector<int> out;
    for (int v : kept) out.push_back(v);
    return out;
}
