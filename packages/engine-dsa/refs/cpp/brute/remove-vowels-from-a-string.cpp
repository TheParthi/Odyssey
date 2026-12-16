string solve(string& s) {
    string t = s;
    size_t i = 0;
    while (i < t.size()) {
        if (string("aeiou").find(t[i]) != string::npos) t = t.substr(0, i) + t.substr(i + 1);
        else i++;
    }
    return t;
}
