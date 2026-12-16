static string psfTrim(const string& s) {
    size_t a = 0, b = s.size();
    while (a < b && isspace((unsigned char)s[a])) a++;
    while (b > a && isspace((unsigned char)s[b - 1])) b--;
    return s.substr(a, b - a);
}
string solve(string& file) {
    int records = 0, skipped = 0, total = 0;
    size_t start = 0;
    while (true) {
        size_t nl = file.find('\n', start);
        string line = psfTrim(file.substr(start, nl == string::npos ? string::npos : nl - start));
        if (!line.empty() && line[0] != '#') {
            size_t comma = line.find(',');
            bool ok = comma != string::npos && line.find(',', comma + 1) == string::npos;
            string name, score;
            if (ok) { name = psfTrim(line.substr(0, comma)); score = psfTrim(line.substr(comma + 1)); }
            if (ok) { size_t z = score.find_first_not_of('0'); score = z == string::npos ? (score.empty() ? score : string("0")) : score.substr(z); }
            if (ok) ok = !name.empty() && !score.empty() && score.size() <= 3 && all_of(score.begin(), score.end(), [](char c) { return c >= '0' && c <= '9'; }) && stoi(score) <= 100;
            if (ok) { records++; total += stoi(score); } else skipped++;
        }
        if (nl == string::npos) break;
        start = nl + 1;
    }
    return "records " + to_string(records) + ", skipped " + to_string(skipped) + ", total " + to_string(total);
}
