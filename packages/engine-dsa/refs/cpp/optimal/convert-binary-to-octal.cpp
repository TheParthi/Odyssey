string solve(string s) {
    string out;
    int group = 0, weight = 1;
    for (int i = (int)s.size() - 1; i >= 0; i--) {
        group += (s[i] - '0') * weight;
        weight *= 2;
        if (weight == 8 || i == 0) {
            out += char('0' + group);
            group = 0;
            weight = 1;
        }
    }
    reverse(out.begin(), out.end());
    size_t start = 0;
    while (start + 1 < out.size() && out[start] == '0') start++;
    return out.substr(start);
}
