string solve(string& s) {
    string t = s;
    size_t k = t.find(' ');
    while (k != string::npos) {
        t = t.substr(0, k) + t.substr(k + 1);
        k = t.find(' ');
    }
    return t;
}
