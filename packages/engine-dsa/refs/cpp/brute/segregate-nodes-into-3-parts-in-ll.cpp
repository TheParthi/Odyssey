vector<int> solve(vector<int>& values) {
    vector<vector<int>> buckets(3);
    int pos = 1;
    for (int v : values) { buckets[pos % 3].push_back(v); pos++; }
    vector<int> out;
    for (auto& b : buckets) out.insert(out.end(), b.begin(), b.end());
    return out;
}
