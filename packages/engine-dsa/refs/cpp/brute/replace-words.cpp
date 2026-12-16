string solve(vector<string>& dictionary, string& sentence) {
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
        string root = words[i];
        for (auto& r : dictionary)
            if (words[i].compare(0, r.size(), r) == 0 && words[i].size() >= r.size() && r.size() < root.size()) root = r;
        if (i) out += " ";
        out += root;
    }
    return out;
}
