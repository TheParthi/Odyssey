string solve(string& str, int pos, int len) {
    string out;
    for (int i = 0; i < (int)str.size(); i++) if (i >= pos && i < pos + len) out += str[i];
    return out;
}
