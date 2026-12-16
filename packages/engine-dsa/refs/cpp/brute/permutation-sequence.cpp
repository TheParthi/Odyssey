string solve(int n, int k) {
    vector<int> p(n);
    for (int d = 1; d <= n; d++) p[d - 1] = d;
    for (int step = 1; step < k; step++) {
        int i = n - 2;
        while (p[i] > p[i + 1]) i--;
        int j = n - 1;
        while (p[j] < p[i]) j--;
        swap(p[i], p[j]);
        reverse(p.begin() + i + 1, p.end());
    }
    string out;
    for (int x : p) out += to_string(x);
    return out;
}
