string solve(string& s) {
    const string words[10] = {"zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine"};
    string out;
    size_t i = 0;
    while (i < s.size()) {
        int found = -1;
        for (int d = 0; d < 10; d++) {
            if (s.compare(i, words[d].size(), words[d]) == 0) found = d;
        }
        if (found >= 0) {
            out += char('0' + found);
            i += words[found].size();
        } else {
            i++;
        }
    }
    return out;
}
