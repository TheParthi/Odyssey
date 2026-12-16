string solve(string& ch) {
    vector<pair<string, string>> groups = {{"Uppercase", "ABCDEFGHIJKLMNOPQRSTUVWXYZ"}, {"Lowercase", "abcdefghijklmnopqrstuvwxyz"}, {"Digit", "0123456789"}};
    for (auto& g : groups) {
        if (g.second.find(ch[0]) != string::npos) return g.first;
    }
    return "Special Character";
}
