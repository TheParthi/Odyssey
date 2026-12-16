string solve(string& s) {
    string best;
    for (size_t i = 0; i < s.size(); i++)
        for (size_t j = i; j < s.size(); j++) {
            string sub = s.substr(i, j - i + 1);
            if (sub.size() > best.size() && equal(sub.begin(), sub.end(), sub.rbegin())) best = sub;
        }
    return best;
}
