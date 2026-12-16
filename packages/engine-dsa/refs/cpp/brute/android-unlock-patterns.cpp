int solve(int m, int n) {
    bool used[10] = {false};
    int count = 0;
    auto crossed = [](int a, int b) {
        return (((a - 1) % 3 + (b - 1) % 3) % 2 == 0 && ((a - 1) / 3 + (b - 1) / 3) % 2 == 0) ? (a + b) / 2 : 0;
    };
    function<void(int, int)> walk = [&](int cur, int len) {
        if (len >= m) count++;
        if (len == n) return;
        used[cur] = true;
        for (int next = 1; next <= 9; next++) {
            int c = crossed(cur, next);
            if (!used[next] && (c == 0 || used[c])) walk(next, len + 1);
        }
        used[cur] = false;
    };
    for (int s = 1; s <= 9; s++) walk(s, 1);
    return count;
}
