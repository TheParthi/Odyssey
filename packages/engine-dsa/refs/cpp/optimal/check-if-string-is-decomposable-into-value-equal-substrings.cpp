bool solve(string& s) {
    int twos = 0;
    size_t i = 0;
    while (i < s.size()) {
        size_t j = i;
        while (j < s.size() && s[j] == s[i]) j++;
        size_t len = j - i;
        if (len % 3 == 1) return false;
        if (len % 3 == 2) twos++;
        if (twos > 1) return false;
        i = j;
    }
    return twos == 1;
}
