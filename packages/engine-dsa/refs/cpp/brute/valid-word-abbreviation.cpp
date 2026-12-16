bool solve(string& word, string& abbr) {
    string pattern;
    long long num = 0;
    for (size_t k = 0; k < abbr.size(); k++) {
        char c = abbr[k];
        if (c >= '0' && c <= '9') {
            if (num == 0 && c == '0') return false;
            num = num * 10 + (c - '0');
        } else {
            pattern.append((size_t) num, '?');
            num = 0;
            pattern.push_back(c);
        }
        if ((long long) pattern.size() + num > (long long) word.size()) return false;
    }
    pattern.append((size_t) num, '?');
    if (pattern.size() != word.size()) return false;
    for (size_t k = 0; k < word.size(); k++) {
        if (pattern[k] != '?' && pattern[k] != word[k]) return false;
    }
    return true;
}
