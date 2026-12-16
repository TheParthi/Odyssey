string solve(string& s) {
    vector<string> parts;
    for (size_t i = 0; i < s.size(); i++) {
        if (s.find(s[i]) == i) {
            int count = 0;
            for (size_t j = 0; j < s.size(); j++) {
                if (s[j] == s[i]) count++;
            }
            if (count > 1) parts.push_back(string(1, s[i]) + to_string(count));
        }
    }
    sort(parts.begin(), parts.end());
    string out;
    for (size_t k = 0; k < parts.size(); k++) {
        if (k > 0) out += " ";
        out += parts[k];
    }
    return out;
}
