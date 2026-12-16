int solve(string& s, int k) {
    int n = (int) s.size(), answer = 0;
    for (int i = 0; i < n; i++) {
        for (int j = i; j < n; j++) {
            map<char, int> count;
            for (int p = i; p <= j; p++) count[s[p]]++;
            int most = 0;
            for (auto& e : count) most = max(most, e.second);
            if (most >= k) answer++;
        }
    }
    return answer;
}
