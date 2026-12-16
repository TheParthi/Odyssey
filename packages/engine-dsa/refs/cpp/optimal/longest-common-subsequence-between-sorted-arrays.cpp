vector<int> solve(vector<vector<int>>& arrays) {
    unordered_map<int, int> seen;
    for (auto& row : arrays) for (int x : row) seen[x]++;
    vector<int> result;
    for (int x : arrays[0]) if (seen[x] == (int)arrays.size()) result.push_back(x);
    return result;
}
