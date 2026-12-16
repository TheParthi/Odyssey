string solve(string& s) {
    static const char* w[] = {"zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine"};
    unordered_map<string, char> digit;
    for (int d = 0; d < 10; d++) digit[w[d]] = (char)('0' + d);
    string out;
    size_t i = 0, n = s.size();
    while (i < n) {
        size_t len = 3;
        while (len <= 5 && !digit.count(s.substr(i, len))) len++;
        if (len <= 5) { out += digit[s.substr(i, len)]; i += len; }
        else i++;
    }
    return out;
}
