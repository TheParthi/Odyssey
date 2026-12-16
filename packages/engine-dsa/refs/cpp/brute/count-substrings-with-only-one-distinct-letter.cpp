int solve(string& s) {
    int count = 0;
    for (size_t i = 0; i < s.size(); i++) {
        size_t j = i;
        while (j < s.size() && s[j] == s[i]) {
            count++;
            j++;
        }
    }
    return count;
}
