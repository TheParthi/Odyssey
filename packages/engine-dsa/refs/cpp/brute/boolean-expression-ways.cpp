static pair<long long, long long> bewF(const string& e, int i, int j) {
    if (i == j) return e[i] == 'T' ? make_pair(1LL, 0LL) : make_pair(0LL, 1LL);
    long long yes = 0, all = 0;
    for (int k = i + 1; k < j; k += 2) {
        pair<long long, long long> l = bewF(e, i, k - 1), r = bewF(e, k + 1, j);
        long long lt = l.first, lf = l.second, rt = r.first, rf = r.second;
        char op = e[k];
        yes += op == '&' ? lt * rt : op == '|' ? lt * rt + lt * rf + lf * rt : lt * rf + lf * rt;
        all += (lt + lf) * (rt + rf);
    }
    return {yes, all - yes};
}

int solve(string& expr) {
    return (int)bewF(expr, 0, (int)expr.size() - 1).first;
}
