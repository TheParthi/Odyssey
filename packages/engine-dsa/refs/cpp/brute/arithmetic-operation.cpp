int solve(int a, int b, string& op) {
    int result = 0;
    if (op == "+") result = a + b;
    if (op == "-") result = a - b;
    if (op == "*") result = a * b;
    if (op == "/") result = a / b;
    if (op == "%") result = a % b;
    return result;
}
