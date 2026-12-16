int solve(string& s) {
    long long all = 0, seen = 0, total = 0;
    for (size_t i = 1; i < s.size(); i++) if (s[i] == 'v' && s[i - 1] == 'v') all++;
    for (size_t i = 0; i < s.size(); i++) {
        if (s[i] == 'o') total += seen * (all - seen);
        else if (i > 0 && s[i - 1] == 'v') seen++;
    }
    return (int)total;
}
