string solve(string s) {
    int counts[26] = {0};
    for (char ch : s) counts[ch - 'a']++;
    string out;
    for (int c = 0; c < 26; c++) {
        if (counts[c] > 0) {
            if (!out.empty()) out += ' ';
            out += char('a' + c);
            out += to_string(counts[c]);
        }
    }
    return out;
}
