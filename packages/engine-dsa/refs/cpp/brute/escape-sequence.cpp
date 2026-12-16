string solve(string& literal) {
    string printed = "";
    size_t i = 0;
    while (i < literal.size()) {
        char c = literal[i];
        if (c != '\\') {
            printed = printed + c;
            i = i + 1;
        } else if (literal[i + 1] == 'n') {
            printed = printed + "\n";
            i = i + 2;
        } else if (literal[i + 1] == 't') {
            printed = printed + "\t";
            i = i + 2;
        } else {
            printed = printed + literal[i + 1];
            i = i + 2;
        }
    }
    return printed;
}
