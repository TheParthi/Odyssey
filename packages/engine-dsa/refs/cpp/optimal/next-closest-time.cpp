string solve(string& time) {
    set<char> digits;
    for (char ch : time) if (ch != ':') digits.insert(ch);
    string t = time;
    char lowest = *digits.begin();
    for (int pos : {4, 3, 1, 0}) {
        char limit = pos == 0 ? '2' : pos == 1 ? (t[0] == '2' ? '3' : '9') : pos == 3 ? '5' : '9';
        auto it = digits.upper_bound(t[pos]);
        if (it != digits.end() && *it <= limit) { t[pos] = *it; return t; }
        t[pos] = lowest;
    }
    return t;
}
