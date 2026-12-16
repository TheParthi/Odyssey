bool solve(int n) {
    const long long fact[10] = {1, 1, 2, 6, 24, 120, 720, 5040, 40320, 362880};
    string s = to_string(n);
    vector<int> digits;
    for (char c : s) digits.push_back(c - '0');
    vector<bool> used(digits.size(), false);
    bool found = false;
    function<void(long long, int, long long)> build = [&](long long value, int size, long long sum) {
        if (size == (int)digits.size()) {
            if (sum == value) found = true;
            return;
        }
        for (size_t i = 0; i < digits.size(); i++) {
            if (used[i] || (size == 0 && digits[i] == 0)) continue;
            used[i] = true;
            build(value * 10 + digits[i], size + 1, sum + fact[digits[i]]);
            used[i] = false;
        }
    };
    build(0, 0, 0);
    return found;
}
