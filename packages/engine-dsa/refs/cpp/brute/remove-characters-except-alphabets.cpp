string solve(string& str) {
    const string letters = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ";
    string out;
    for (char ch : str) {
        if (letters.find(ch) != string::npos) out += ch;
    }
    return out;
}
