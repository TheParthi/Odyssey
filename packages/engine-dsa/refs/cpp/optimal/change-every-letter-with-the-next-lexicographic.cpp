string solve(string& s) {
    string out;
    for (char c : s) {
        if (c == 'z' || c == 'Z') out += (char)(c - 25);
        else if ((c >= 'a' && c < 'z') || (c >= 'A' && c < 'Z')) out += (char)(c + 1);
        else out += c;
    }
    return out;
}
