string solve(string& s, int k) {
    long long pos = 0;
    int run = 0;
    for (char ch : s) {
        if (ch == ' ') {
            if (pos == k) return " ";
            pos++;
            run = 0;
            continue;
        }
        run++;
        for (int r = 0; r < run; r++) {
            if (pos == k) return string(1, ch);
            pos++;
        }
    }
    return "";
}
