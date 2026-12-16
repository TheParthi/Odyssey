int solve(string& s) {
    int n = (int) s.size(), answer = 0;
    for (int i = 0; i < n; i++) {
        for (int j = i; j < n; j++) {
            string sub = s.substr(i, j - i + 1);
            set<char> letters(sub.begin(), sub.end());
            if ((int) letters.size() == (int) sub.size()) answer++;
        }
    }
    return answer;
}
