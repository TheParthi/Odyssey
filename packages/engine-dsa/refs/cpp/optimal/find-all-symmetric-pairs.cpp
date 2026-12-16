vector<vector<int>> solve(vector<vector<int>>& pairs) {
    auto key = [](int a, int b) { return ((long long)a << 32) ^ (unsigned int)b; };
    unordered_set<long long> seen;
    vector<vector<int>> result;
    for (auto& p : pairs) {
        if (seen.count(key(p[1], p[0]))) result.push_back(p);
        seen.insert(key(p[0], p[1]));
    }
    return result;
}
