vector<int> solve(int a, int b) {
    int x = a, y = b;
    x = x ^ y;
    y = x ^ y;
    x = x ^ y;
    return {x, y};
}
