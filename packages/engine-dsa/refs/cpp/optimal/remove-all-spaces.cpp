string solve(string& s) {
    string kept;
    for (char ch : s) if (ch != ' ') kept.push_back(ch);
    return kept;
}
