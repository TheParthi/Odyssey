int solve(string& s) {
    vector<int> last(26, -1);
    int left = 0, answer = 0;
    for (int j = 0; j < (int)s.size(); j++) {
        int c = s[j] - 'a';
        if (last[c] >= left) left = last[c] + 1;
        last[c] = j;
        answer += j - left + 1;
    }
    return answer;
}
