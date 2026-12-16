string solve(string& s) {
    string best = s;
    for (size_t i = 0; i < s.size(); i++) {
        string cand = s.substr(0, i) + s.substr(i + 1);
        if (cand < best) best = cand;
    }
    return best;
}
