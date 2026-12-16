static string expandTextSub(const string& text, map<string, string>& value, map<string, string>& done);

static string expandSub(const string& key, map<string, string>& value, map<string, string>& done) {
    auto it = done.find(key);
    if (it != done.end()) return it->second;
    string out = expandTextSub(value[key], value, done);
    done[key] = out;
    return out;
}

static string expandTextSub(const string& text, map<string, string>& value, map<string, string>& done) {
    vector<string> parts;
    string cur;
    for (char ch : text) {
        if (ch == '%') {
            parts.push_back(cur);
            cur.clear();
        } else cur += ch;
    }
    parts.push_back(cur);
    string out;
    for (size_t i = 0; i < parts.size(); i++) out += (i % 2 == 1) ? expandSub(parts[i], value, done) : parts[i];
    return out;
}

string solve(vector<vector<string>>& replacements, string& text) {
    map<string, string> value, done;
    for (auto& r : replacements) value[r[0]] = r[1];
    return expandTextSub(text, value, done);
}
