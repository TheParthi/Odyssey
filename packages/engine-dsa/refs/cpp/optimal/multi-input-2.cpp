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
    size_t nl = stdin.find('\n');
    string name = stdin.substr(0, nl);
    string age = "NaN";
    if (nl != string::npos) {
        size_t nl2 = stdin.find('\n', nl + 1);
        age = parseIntJs(stdin.substr(nl + 1, nl2 == string::npos ? string::npos : nl2 - nl - 1));
    }
    string printed = name + "\n" + age;
    return printed;
}
