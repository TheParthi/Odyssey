string solve(string& text) {
    size_t s = text.find_first_not_of(" \t\n\r\f\v"), e = text.find_last_not_of(" \t\n\r\f\v");
    string t = s == string::npos ? "" : text.substr(s, e - s + 1);
    size_t i = 0;
    bool neg = false;
    if (i < t.size() && (t[i] == '+' || t[i] == '-')) { neg = t[i] == '-'; i++; }
    if (i == t.size()) return "Invalid";
    for (size_t j = i; j < t.size(); j++) if (!isdigit((unsigned char)t[j])) return "Invalid";
    string d = t.substr(i);
    size_t k = d.find_first_not_of('0');
    d = k == string::npos ? "0" : d.substr(k);
    if (d.size() > 3) return "Invalid";
    int value = stoi(d) * (neg ? -1 : 1);
    if (value < -100 || value > 100) return "Invalid";
    return "Valid";
}
