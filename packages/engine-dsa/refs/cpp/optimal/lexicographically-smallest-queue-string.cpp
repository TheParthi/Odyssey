string solve(string& s, int k) {
    if (k >= 2) {
        string c = s;
        sort(c.begin(), c.end());
        return c;
    }
    string best = s;
    for (size_t i = 1; i < s.size(); i++) {
        string turned = s.substr(i) + s.substr(0, i);
        if (turned < best) best = turned;
    }
    return best;
}
