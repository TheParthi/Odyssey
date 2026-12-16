vector<string> splitWords(const string& s) {
    vector<string> words;
    string cur;
    for (size_t i = 0; i < s.size(); i++) {
        if (s[i] == ' ') { words.push_back(cur); cur.clear(); }
        else cur += s[i];
    }
    words.push_back(cur);
    return words;
}

string solve(string& s) {
    vector<string> words = splitWords(s);
    for (size_t i = 0; i < words.size(); i++) {
        bool wins = true;
        for (size_t j = 0; j < words.size(); j++) {
            if (words[j].size() > words[i].size() || (j < i && words[j].size() == words[i].size())) wins = false;
        }
        if (wins) return words[i];
    }
    return "";
}
