string solve(string& str) {
    string kept;
    for (char c : str) if (c != ' ') kept += c;
    return kept;
}
