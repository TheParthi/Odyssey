int solve(string& s) {
    int count = 0;
    for (size_t i = 0; i < s.size(); i++)
        if (s[i] != ' ' && (i == 0 || s[i - 1] == ' ')) count++;
    return count;
}
