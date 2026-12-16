string solve(string& str) {
    string s = str;
    size_t at = s.find(' ');
    while (at != string::npos) {
        s = s.substr(0, at) + s.substr(at + 1);
        at = s.find(' ');
    }
    return s;
}
