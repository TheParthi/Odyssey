static string parseIntJs(const string& s) {
    size_t i = 0, n = s.size();
    while (i < n && isspace((unsigned char)s[i])) i++;
    bool neg = false;
    if (i < n && (s[i] == '+' || s[i] == '-')) { neg = s[i] == '-'; i++; }
    size_t j = i;
    while (j < n && isdigit((unsigned char)s[j])) j++;
    if (j == i) return "NaN";
    string d = s.substr(i, j - i);
    size_t k = d.find_first_not_of('0');
    d = k == string::npos ? "0" : d.substr(k);
    return (neg && d != "0" ? "-" : "") + d;
}

string solve(string& stdin) {
    istringstream in(stdin);
    vector<string> tokens;
    string tok;
    while (in >> tok) tokens.push_back(tok);
    string name = tokens.empty() ? "" : tokens[0];
    string age = tokens.size() > 1 ? parseIntJs(tokens[1]) : "NaN";
    string printed = name + "\n" + age;
    return printed;
}
