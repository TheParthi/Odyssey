string solve(string& s) {
    int count[58] = {0};
    for (unsigned char ch : s) {
        int c = (int)ch - 65;
        if ((c >= 0 && c < 26) || (c >= 32 && c < 58)) count[c]++;
    }
    string out;
    for (int c = 0; c < 58; c++) out.append(count[c], (char)(c + 65));
    return out;
}
