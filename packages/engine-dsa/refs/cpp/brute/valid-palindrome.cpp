bool solve(string& s) {
    string clean, back;
    for (char ch : s) {
        char c = (char)tolower((unsigned char)ch);
        if ((c >= 'a' && c <= 'z') || (c >= '0' && c <= '9')) clean += c;
    }
    for (int j = (int)clean.size() - 1; j >= 0; j--) back += clean[j];
    return clean == back;
}
