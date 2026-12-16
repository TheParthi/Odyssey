string solve(string s1, string s2) {
    if (s1.find(s2) != string::npos) return s1;
    if (s2.find(s1) != string::npos) return s2;
    vector<pair<string, string>> pairs = {{s1, s2}, {s2, s1}};
    string best = "";
    for (auto& pr : pairs) {
        const string& a = pr.first;
        const string& b = pr.second;
        for (int t = 0; t < (int)min(a.size(), b.size()); t++) {
            if (a.compare(a.size() - t, t, b, 0, t) == 0) {
                string cand = a + b.substr(t);
                if (best.empty() || cand.size() < best.size() || (cand.size() == best.size() && cand < best)) best = cand;
            }
        }
    }
    return best;
}
