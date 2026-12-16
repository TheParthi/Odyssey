static string muAbbrev(const string& word, int mask) {
    string out;
    int run = 0;
    for (int i = 0; i < (int)word.size(); i++) {
        if ((mask >> i) & 1) {
            if (run > 0) out += to_string(run);
            out += word[i];
            run = 0;
        } else run++;
    }
    if (run > 0) out += to_string(run);
    return out;
}

string solve(string& target, vector<string>& dictionary) {
    int m = target.size();
    vector<int> diffs;
    for (auto& w : dictionary)
        if ((int)w.size() == m) {
            int d = 0;
            for (int i = 0; i < m; i++) if (w[i] != target[i]) d |= 1 << i;
            diffs.push_back(d);
        }
    if (diffs.empty()) return to_string(m);
    string best;
    int bestLen = m + 1;
    for (int mask = 0; mask < (1 << m); mask++) {
        bool ok = true;
        for (int d : diffs) if ((mask & d) == 0) { ok = false; break; }
        if (!ok) continue;
        int len = 0;
        for (int i = 0; i < m; i++) if (((mask >> i) & 1) || i == 0 || ((mask >> (i - 1)) & 1)) len++;
        if (len < bestLen) { best = muAbbrev(target, mask); bestLen = len; }
        else if (len == bestLen) { string s = muAbbrev(target, mask); if (s < best) best = s; }
    }
    return best;
}
