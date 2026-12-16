int solve(string& s) {
    vector<int> lens;
    size_t i = 0;
    while (i < s.size()) {
        size_t j = i;
        while (j < s.size() && s[j] == s[i]) j++;
        lens.push_back(j - i);
        i = j;
    }
    int best = 0;
    for (int a : lens) {
        int same = 0;
        for (int b : lens) if (b == a) same++;
        best = max(best, same);
    }
    return best;
}
