int solve(string& s) {
    int seen[26] = {0};
    int count = 0;
    for (char ch : s) {
        int c = ch - 'a';
        seen[c]++;
        count += seen[c];
    }
    return count;
}
