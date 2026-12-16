string solve(string& s, int k) {
    string t = s;
    bool merged = true;
    while (merged) {
        merged = false;
        for (int i = 0; i < (int)t.size() && !merged; i++) {
            for (int j = i + 1; j <= i + k && j < (int)t.size() && !merged; j++) {
                if (t[i] == t[j]) {
                    t.erase(t.begin() + j);
                    merged = true;
                }
            }
        }
    }
    return t;
}
