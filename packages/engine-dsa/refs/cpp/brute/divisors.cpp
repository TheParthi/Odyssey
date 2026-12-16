vector<int> solve(int n) {
    vector<int> out;
    for (int i = 1; i <= n; i++) if (n % i == 0) out.push_back(i);
    return out;
}
