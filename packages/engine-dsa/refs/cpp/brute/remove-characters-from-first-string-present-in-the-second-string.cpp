string solve(string& str1, string& str2) {
    string result;
    for (char c : str1) {
        bool found = false;
        for (char d : str2) {
            if (c == d) {
                found = true;
                break;
            }
        }
        if (!found) {
            result += c;
        }
    }
    return result;
}
