string solve(string& s) {
    string best;
    int n = s.size();
    for (int i = 0; i < n; i++)
        for (int j = i; j < n; j++) {
            string sub = s.substr(i, j - i + 1);
            if (sub[0] == '0' || (sub.back() - '0') % 2 == 0) continue;
            if (sub.size() > best.size() || (sub.size() == best.size() && sub > best)) best = sub;
        }
    return best;
}
