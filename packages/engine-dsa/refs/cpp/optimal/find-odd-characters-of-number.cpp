int solve(int n) {
    static const char* WORDS[] = {"zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine"};
    int cnt[26] = {};
    for (char d : to_string(n)) for (const char* p = WORDS[d - '0']; *p; p++) cnt[*p - 'a']++;
    int odd = 0;
    for (int c : cnt) if (c % 2 == 1) odd++;
    return odd;
}
