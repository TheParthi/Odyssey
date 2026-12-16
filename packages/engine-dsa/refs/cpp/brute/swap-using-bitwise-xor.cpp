vector<int> solve(int a, int b) {
    int x = a, y = b;
    int temp = x;
    x = y;
    y = temp;
    return {x, y};
}
