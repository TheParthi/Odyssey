string solve(string& s, string& t) {
    int ones = 0;
    for (char c : t) if (c == '1') ones++;
    int zeros = t.size() - ones;
    string out;
    out.reserve(s.size());
    for (char c : s) {
        if (c == '1' && zeros > 0) { zeros--; out += '1'; }
        else if (c == '0' && ones > 0) { ones--; out += '1'; }
        else if (c == '1') { ones--; out += '0'; }
        else { zeros--; out += '0'; }
    }
    return out;
}
