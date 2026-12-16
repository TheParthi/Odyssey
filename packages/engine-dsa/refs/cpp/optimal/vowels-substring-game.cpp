bool solve(string& s) {
    for (char ch : s) if (string("aeiou").find(ch) != string::npos) return true;
    return false;
}
