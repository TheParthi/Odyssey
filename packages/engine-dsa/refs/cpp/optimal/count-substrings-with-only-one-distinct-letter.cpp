int solve(string& s) {
    int count = 0, run = 0;
    for (int i = 0; i < (int)s.size(); i++) {
        if (i > 0 && s[i] == s[i - 1]) run++;
        else run = 1;
        count += run;
    }
    return count;
}
