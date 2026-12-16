vector<int> solve(int n) {
    vector<int> res;
    for (int a = 1; 2 * a * a * a <= n; a++) {
        for (int b = a; a * a * a + b * b * b <= n; b++) {
            int x = a * a * a + b * b * b;
            for (int c = a + 1; 2 * c * c * c <= x; c++) {
                int d = (int)llround(cbrt((double)(x - c * c * c)));
                if (d >= c && c * c * c + d * d * d == x && find(res.begin(), res.end(), x) == res.end()) {
                    res.push_back(x);
                }
            }
        }
    }
    sort(res.begin(), res.end());
    return res;
}
