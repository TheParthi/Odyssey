string solve(string s) {
    vector<string> parts;
    for (int c = 0; c < 26; c++) {
        char letter = (char)(97 + c);
        int count = 0;
        for (size_t i = 0; i < s.size(); i++) {
            if (s[i] == letter) count++;
        }
        if (count > 0) parts.push_back(string(1, letter) + to_string(count));
    }
    string out;
    for (size_t i = 0; i < parts.size(); i++) {
        if (i > 0) out += ' ';
        out += parts[i];
    }
    return out;
}
