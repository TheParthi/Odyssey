vector<int> solve(int n) {
    vector<int> out;
    for (int d = 1; d <= n; d++) {
        if (n % d == 0) out.push_back(d);
    }
    return out;
}
