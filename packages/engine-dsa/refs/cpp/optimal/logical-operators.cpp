int solve(int a, int b, string& op) {
    bool left = a != 0;
    if (op == "&&") return left && b != 0 ? 1 : 0;
    return left || b != 0 ? 1 : 0;
}
