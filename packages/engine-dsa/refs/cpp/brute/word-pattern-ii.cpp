static bool fitsWPB(const string& pattern, const vector<string>& pieces) {
    map<char, string> toWord;
    map<string, char> toLetter;
    for (size_t i = 0; i < pattern.size(); i++) {
        char c = pattern[i];
        const string& w = pieces[i];
        auto a = toWord.find(c);
        if (a != toWord.end() && a->second != w) return false;
        auto b = toLetter.find(w);
        if (b != toLetter.end() && b->second != c) return false;
        toWord[c] = w; toLetter[w] = c;
    }
    return true;
}

static bool cutWPB(const string& pattern, const string& s, int start, vector<string>& pieces) {
    if (pieces.size() == pattern.size()) return start == (int)s.size() && fitsWPB(pattern, pieces);
    for (int end = start + 1; end <= (int)s.size(); end++) {
        pieces.push_back(s.substr(start, end - start));
        bool found = cutWPB(pattern, s, end, pieces);
        pieces.pop_back();
        if (found) return true;
    }
    return false;
}

bool solve(string& pattern, string& s) {
    vector<string> pieces;
    return cutWPB(pattern, s, 0, pieces);
}
