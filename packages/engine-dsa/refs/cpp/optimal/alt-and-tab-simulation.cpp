vector<int> solve(vector<int>& windows, vector<int>& queries) {
    unordered_set<int> seen;
    vector<int> out;
    for (int k = (int)queries.size() - 1; k >= 0; k--)
        if (seen.insert(queries[k]).second) out.push_back(queries[k]);
    for (int w : windows)
        if (!seen.count(w)) out.push_back(w);
    return out;
}
