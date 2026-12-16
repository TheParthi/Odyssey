string solve(string& s) {
    int count[26] = {0};
    for (char ch : s) count[ch - 'a']++;
    string out;
    for (int c = 0; c < 26; c++) {
        if (count[c] > 1) {
            if (!out.empty()) out += ' ';
            out += (char)('a' + c);
            out += to_string(count[c]);
        }
    }
    return out;
}
