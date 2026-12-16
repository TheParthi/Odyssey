vector<int> solve(int a, int b) {
    int sum = a + b;
    int diff = a - b;
    int prod = 0;
    for (int k = 0; k < b; k++) prod += a;
    int quot = 0;
    int rem = a;
    while (rem >= b) {
        rem -= b;
        quot++;
    }
    return {sum, diff, prod, quot, rem};
}
