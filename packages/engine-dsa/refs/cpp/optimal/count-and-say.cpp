string solve(int n) {
    string term = "1";
    for (int k = 2; k <= n; k++) {
        string next;
        int count = 1;
        for (size_t i = 1; i <= term.size(); i++) {
            if (i < term.size() && term[i] == term[i - 1]) count++;
            else {
                next += to_string(count);
                next += term[i - 1];
                count = 1;
            }
        }
        term = next;
    }
    return term;
}
