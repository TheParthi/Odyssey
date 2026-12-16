string solve(string& str, int pos, int len) {
    string out;
    for (int i = pos; i < pos + len; i++) out += str[i];
    return out;
}
