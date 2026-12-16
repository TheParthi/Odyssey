int solve(string& s, int k) {
    int n = (int) s.size(), answer = 0;
    for (int i = 0; i < n; i++) {
        map<char, int> count;
        for (int j = i; j < n; j++) {
            if (++count[s[j]] >= k) {
                answer += n - j;
                break;
            }
        }
    }
    return answer;
}
