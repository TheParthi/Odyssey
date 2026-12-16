int solve(string& s) {
    int n = (int) s.size(), answer = 0;
    for (int i = 0; i < n; i++) {
        set<char> seen;
        for (int j = i; j < n; j++) {
            if (seen.count(s[j])) break;
            seen.insert(s[j]);
            answer++;
        }
    }
    return answer;
}
