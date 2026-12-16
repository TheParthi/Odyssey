static string trimWs(const string& s) {
    size_t a = 0, b = s.size();
    while (a < b && isspace((unsigned char)s[a])) a++;
    while (b > a && isspace((unsigned char)s[b - 1])) b--;
    return s.substr(a, b - a);
}

static vector<string> splitOn(const string& s, char d) {
    vector<string> out;
    size_t start = 0;
    while (true) {
        size_t p = s.find(d, start);
        out.push_back(s.substr(start, p == string::npos ? string::npos : p - start));
        if (p == string::npos) break;
        start = p + 1;
    }
    return out;
}

string solve(string& file) {
    int count = splitOn(file, '\n').size();
    int records = 0, skipped = 0;
    long long total = 0;
    for (int k = 0; k < count; k++) {
        string line = trimWs(splitOn(file, '\n')[k]);
        if (line.empty() || line[0] == '#') continue;
        vector<string> parts = splitOn(line, ',');
        string name = trimWs(parts[0]);
        string score = parts.size() == 2 ? trimWs(parts[1]) : "";
        bool digits = !score.empty() && all_of(score.begin(), score.end(), [](char c) { return c >= '0' && c <= '9'; });
        if (name.empty() || !digits || stod(score) > 100) { skipped++; continue; }
        records++;
        total += stoll(score);
    }
    return "records " + to_string(records) + ", skipped " + to_string(skipped) + ", total " + to_string(total);
}
