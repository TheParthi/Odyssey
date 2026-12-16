string solve(string& s) {
    int freq[256] = {0};
    for (unsigned char c : s) freq[c]++;
    string out;
    for (unsigned char c : s) {
        if (freq[c] == 1) {
            if (!out.empty()) out += ',';
            out += (char)c;
        }
    }
    return out;
}
