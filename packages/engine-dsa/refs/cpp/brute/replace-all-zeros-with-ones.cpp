int solve(int n) {
    string digits = to_string(n);
    for (char& d : digits) {
        if (d == '0') d = '1';
    }
    return stoi(digits);
}
