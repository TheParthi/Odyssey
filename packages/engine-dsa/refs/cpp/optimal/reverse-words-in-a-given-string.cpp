string solve(string& s) {
    vector<string> words;
    string word;
    for (char c : s) {
        if (c != ' ') word += c;
        else if (!word.empty()) { words.push_back(word); word.clear(); }
    }
    if (!word.empty()) words.push_back(word);
    string result;
    for (int k = (int)words.size() - 1; k >= 0; k--) {
        if (!result.empty()) result += ' ';
        result += words[k];
    }
    return result;
}
