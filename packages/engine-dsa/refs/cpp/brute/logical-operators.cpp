int solve(int a, int b, string& op) {
    int x = 0;
    if (a != 0) x = 1;
    int y = 0;
    if (b != 0) y = 1;
    int result = 0;
    if (op == "&&") {
        if (x == 1 && y == 1) result = 1;
    } else {
        if (x == 1 || y == 1) result = 1;
    }
    return result;
}
