string abbreviate(const string& word, int mask) {
    string out;
    int run = 0;
    for (size_t i = 0; i < word.size(); i++) {
        if ((mask >> i) & 1) {
            if (run > 0) out += to_string(run);
            out += word[i];
            run = 0;
        } else run++;
    }
    if (run > 0) out += to_string(run);
    return out;
}

bool matchesAbbr(const string& abbr, const string& word) {
    size_t p = 0, q = 0, num = 0;
    while (p < abbr.size()) {
        char ch = abbr[p];
        if (ch >= '0' && ch <= '9') { num = num * 10 + (ch - '0'); p++; }
        else {
            q += num; num = 0;
            if (q >= word.size() || word[q] != ch) return false;
            p++; q++;
        }
    }
    return q + num == word.size();
}

string solve(string& target, vector<string>& dictionary) {
    int m = target.size();
    string best;
    int bestLen = m + 1;
    for (int mask = 0; mask < (1 << m); mask++) {
        string s = abbreviate(target, mask);
        int len = 0;
        for (size_t i = 0; i < s.size(); i++) {
            if (isdigit((unsigned char)s[i]) && i > 0 && isdigit((unsigned char)s[i - 1])) continue;
            len++;
        }
        bool free = true;
        for (auto& w : dictionary) if (matchesAbbr(s, w)) free = false;
        if (free && (len < bestLen || (len == bestLen && s < best))) { best = s; bestLen = len; }
    }
    return best;
}
