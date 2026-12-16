string solve(string& s) {
    bool seen[256] = {false};
    string out;
    for (char ch : s) {
        unsigned char c = ch;
        if (!seen[c]) { seen[c] = true; out += ch; }
    }
    return out;
}
