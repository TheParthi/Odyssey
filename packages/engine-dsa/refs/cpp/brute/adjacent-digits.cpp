int solve(int a, int b) {
    int count = 0;
    for (long long x = a; x <= b; x++) {
        string s = to_string(x);
        bool good = true;
        for (size_t k = 1; k < s.size(); k++) {
            if (s[k] == s[k - 1]) {
                good = false;
                break;
            }
        }
        if (good) count++;
    }
    return count;
}
