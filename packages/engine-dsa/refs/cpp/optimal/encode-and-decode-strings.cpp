string encodeList(const vector<string>& list) {
    string out;
    for (const string& item : list) out += to_string(item.size()) + "#" + item;
    return out;
}

vector<string> decodeText(const string& text) {
    vector<string> parts;
    size_t i = 0;
    while (i < text.size()) {
        size_t j = i;
        while (text[j] != '#') j++;
        size_t len = stoul(text.substr(i, j - i));
        parts.push_back(text.substr(j + 1, len));
        i = j + 1 + len;
    }
    return parts;
}

vector<string> solve(vector<string>& strs) {
    return decodeText(encodeList(strs));
}
