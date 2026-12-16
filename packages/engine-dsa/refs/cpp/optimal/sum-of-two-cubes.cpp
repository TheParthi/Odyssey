vector<int> solve(int n) {
    unordered_map<long long, int> ways;
    for (long long a = 1; 2 * a * a * a <= n; a++)
        for (long long b = a; a * a * a + b * b * b <= n; b++) ways[a * a * a + b * b * b]++;
    vector<int> res;
    for (auto& [x, k] : ways) if (k >= 2) res.push_back((int)x);
    sort(res.begin(), res.end());
    return res;
}
