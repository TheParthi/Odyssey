string solve(string& s) {
    vector<string> words;
    string cur;
    for (size_t i = 0; i < s.size(); i++) {
        if (s[i] == ' ') { words.push_back(cur); cur.clear(); }
        else cur += s[i];
    }
    words.push_back(cur);
    string out;
    for (size_t w = 0; w < words.size(); w++) {
        string word = words[w];
        if (word.size() == 1) {
            word[0] = (char) toupper(word[0]);
        } else if (word.size() > 1) {
            word[0] = (char) toupper(word[0]);
            word[word.size() - 1] = (char) toupper(word[word.size() - 1]);
        }
        if (w > 0) out += ' ';
        out += word;
    }
    return out;
}
