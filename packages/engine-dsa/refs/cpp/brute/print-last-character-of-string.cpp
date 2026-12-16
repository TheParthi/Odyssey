string solve(string& s) {
    string last = "";
    for (char ch : s) last = string(1, ch);
    return last;
}
