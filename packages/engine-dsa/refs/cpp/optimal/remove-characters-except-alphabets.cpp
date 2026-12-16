string solve(string& str) {
    string kept;
    for (char c : str)
        if ((c >= 'A' && c <= 'Z') || (c >= 'a' && c <= 'z')) kept += c;
    return kept;
}
