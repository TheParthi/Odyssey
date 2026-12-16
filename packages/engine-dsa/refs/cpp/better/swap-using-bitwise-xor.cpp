vector<int> solve(int a, int b) {
    long long x = a, y = b;
    x = x + y;
    y = x - y;
    x = x - y;
    return {(int)x, (int)y};
}
