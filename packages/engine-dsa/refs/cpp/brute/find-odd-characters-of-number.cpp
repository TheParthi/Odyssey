int solve(int n) {
    const char* words[] = {"zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine"};
    string s;
    for (char d : to_string(n)) s += words[d - '0'];
    int odd = 0;
    for (size_t i = 0; i < s.size(); i++) {
        if (s.find(s[i]) != i) continue;
        int count = 0;
        for (size_t j = 0; j < s.size(); j++) if (s[j] == s[i]) count++;
        if (count % 2 == 1) odd++;
    }
    return odd;
}
