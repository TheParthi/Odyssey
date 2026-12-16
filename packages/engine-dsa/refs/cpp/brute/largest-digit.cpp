int solve(int n) {
    string digits = to_string(n);
    sort(digits.begin(), digits.end(), greater<char>());
    return digits[0] - '0';
}
