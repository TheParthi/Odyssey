string solve(int n) {
    if (n == 1) return "1";
    long long rest = n;
    string digits;
    for (int d = 9; d >= 2; d--) {
        while (rest % d == 0) { rest /= d; digits.push_back('0' + d); }
    }
    if (rest != 1) return "-1";
    reverse(digits.begin(), digits.end());
    return digits;
}
