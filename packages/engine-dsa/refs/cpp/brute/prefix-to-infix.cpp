static bool isOpTok(const string& t) {
    return t.size() == 1 && string("+-*/^").find(t[0]) != string::npos;
}

string solve(string& s) {
    vector<string> parts;
    for (char c : s) parts.push_back(string(1, c));
    while (parts.size() > 1) {
        int k = (int)parts.size() - 1;
        while (!isOpTok(parts[k])) k--;
        string joined = "(" + parts[k + 1] + parts[k] + parts[k + 2] + ")";
        parts.erase(parts.begin() + k, parts.begin() + k + 3);
        parts.insert(parts.begin() + k, joined);
    }
    return parts.empty() ? "" : parts[0];
}
