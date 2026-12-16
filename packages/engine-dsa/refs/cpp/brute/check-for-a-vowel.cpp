bool solve(string& ch) {
    string vowels = "aeiouAEIOU";
    for (size_t k = 0; k < vowels.size(); k++) {
        if (vowels[k] == ch[0]) return true;
    }
    return false;
}
