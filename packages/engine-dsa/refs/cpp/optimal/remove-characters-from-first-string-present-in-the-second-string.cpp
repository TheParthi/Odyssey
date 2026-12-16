string solve(string& str1, string& str2) {
    bool banned[256] = {false};
    for (unsigned char c : str2) banned[c] = true;
    string r;
    for (unsigned char c : str1) if (!banned[c]) r += (char)c;
    return r;
}
