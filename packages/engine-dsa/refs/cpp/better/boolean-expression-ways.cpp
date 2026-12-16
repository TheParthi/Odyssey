static pair<long long, long long> bewF(const string& e, vector<vector<pair<long long, long long>>>& memo, vector<vector<char>>& seen, int i, int j) {
    if (i == j) return e[i] == 'T' ? make_pair(1LL, 0LL) : make_pair(0LL, 1LL);
    if (seen[i][j]) return memo[i][j];
    long long yes = 0, all = 0;
    for (int k = i + 1; k < j; k += 2) {
        pair<long long, long long> l = bewF(e, memo, seen, i, k - 1), r = bewF(e, memo, seen, k + 1, j);
        long long lt = l.first, lf = l.second, rt = r.first, rf = r.second;
        char op = e[k];
        yes += op == '&' ? lt * rt : op == '|' ? lt * rt + lt * rf + lf * rt : lt * rf + lf * rt;
        all += (lt + lf) * (rt + rf);
    }
    seen[i][j] = 1;
    return memo[i][j] = {yes, all - yes};
}

int solve(string& expr) {
    int n = expr.size();
    vector<vector<pair<long long, long long>>> memo(n, vector<pair<long long, long long>>(n));
    vector<vector<char>> seen(n, vector<char>(n, 0));
    return (int)bewF(expr, memo, seen, 0, n - 1).first;
}
