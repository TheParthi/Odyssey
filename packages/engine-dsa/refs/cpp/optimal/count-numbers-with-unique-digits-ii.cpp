static long long permUD(int n, int r) {
    long long p = 1;
    for (int t = 0; t < r; t++) p *= n - t;
    return p;
}

static long long upToUD(int x) {
    string s = to_string(x);
    int len = s.size();
    long long total = 0;
    for (int k = 1; k < len; k++) total += 9 * permUD(9, k - 1);
    bool used[10] = {false};
    for (int i = 0; i < len; i++) {
        int top = s[i] - '0';
        for (int d = i == 0 ? 1 : 0; d < top; d++) if (!used[d]) total += permUD(9 - i, len - i - 1);
        if (used[top]) return total;
        used[top] = true;
    }
    return total + 1;
}

int solve(int a, int b) {
    return (int)(upToUD(b) - (a > 1 ? upToUD(a - 1) : 0));
}
