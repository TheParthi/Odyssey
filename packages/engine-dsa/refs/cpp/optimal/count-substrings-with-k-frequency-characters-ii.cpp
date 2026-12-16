int solve(string& s, int k) {
    vector<int> count(256, 0);
    int left = 0;
    long long answer = 0;
    for (int right = 0; right < (int)s.size(); right++) {
        unsigned char ch = s[right];
        count[ch]++;
        while (count[ch] >= k) { count[(unsigned char)s[left]]--; left++; }
        answer += left;
    }
    return (int)answer;
}
