int solve(string& a, string& b) {
    string rep;
    int count = 0;
    while (rep.size() < b.size() + 2 * a.size()) {
        rep += a;
        count++;
        for (size_t p = 0; p + b.size() <= rep.size(); p++) {
            size_t k = 0;
            while (k < b.size() && rep[p + k] == b[k]) {
                k++;
            }
            if (k == b.size()) {
                return count;
            }
        }
    }
    return -1;
}
