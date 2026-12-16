int solve(string& s, int count) {
    int n = (int) s.size(), answer = 0;
    for (int i = 0; i < n; i++) {
        for (int j = i; j < n; j++) {
            map<char, int> freq;
            for (int k = i; k <= j; k++) freq[s[k]]++;
            bool ok = true;
            for (auto& e : freq) if (e.second != count) ok = false;
            if (ok) answer++;
        }
    }
    return answer;
}
