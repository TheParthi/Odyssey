string solve(string& s) {
    string out;
    for (char c : s) {
        if (c >= 'a' && c <= 'z') out += (char)(c - 32);
        else if (c >= 'A' && c <= 'Z') out += (char)(c + 32);
        else out += c;
    }
    return out;
}
