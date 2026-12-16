string solve(string& s) {
    const string small = "abcdefghijklmnopqrstuvwxyz";
    const string big = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
    string out;
    for (size_t i = 0; i < s.size(); i++) {
        char c = s[i];
        size_t a = small.find(c), b = big.find(c);
        if (a != string::npos) out += big[a];
        else if (b != string::npos) out += small[b];
        else out += c;
    }
    return out;
}
