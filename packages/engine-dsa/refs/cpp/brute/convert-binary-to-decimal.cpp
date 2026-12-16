int solve(string s) {
    int value = 0;
    for (size_t i = 0; i < s.size(); i++) {
        if (s[i] == '1') {
            int power = 1;
            for (size_t k = 0; k + 1 + i < s.size(); k++) power *= 2;
            value += power;
        }
    }
    return value;
}
