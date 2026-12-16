string solve(vector<string>& dictionary, string& sentence) {
    unordered_set<string> roots(dictionary.begin(), dictionary.end());
    vector<string> words;
    size_t start = 0;
    while (true) {
        size_t p = sentence.find(' ', start);
        words.push_back(sentence.substr(start, p == string::npos ? string::npos : p - start));
        if (p == string::npos) break;
        start = p + 1;
    }
    string out;
    for (size_t i = 0; i < words.size(); i++) {
        for (size_t len = 1; len <= words[i].size(); len++) {
            string prefix = words[i].substr(0, len);
            if (roots.count(prefix)) { words[i] = prefix; break; }
        }
        if (i) out += " ";
        out += words[i];
    }
    return out;
}
