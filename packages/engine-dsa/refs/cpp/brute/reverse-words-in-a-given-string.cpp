string solve(string& s) {
    string result;
    string word;
    for (char ch : s) {
        if (ch != ' ') {
            word += ch;
        } else if (!word.empty()) {
            result = result.empty() ? word : word + " " + result;
            word.clear();
        }
    }
    if (!word.empty()) result = result.empty() ? word : word + " " + result;
    return result;
}
