string solve(string& s) {
    string out;
    for (char ch : s)
        if (ch != 'a' && ch != 'e' && ch != 'i' && ch != 'o' && ch != 'u') out += ch;
    return out;
}
