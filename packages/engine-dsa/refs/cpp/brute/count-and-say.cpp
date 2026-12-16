string solve(int n) {
    string term = "1";
    for (int k = 2; k <= n; k++) {
        string next;
        size_t i = 0;
        while (i < term.size()) {
            char d = term[i];
            int c = 0;
            while (i < term.size() && term[i] == d) {
                c++;
                i++;
            }
            next += to_string(c);
            next += d;
        }
        term = next;
    }
    return term;
}
