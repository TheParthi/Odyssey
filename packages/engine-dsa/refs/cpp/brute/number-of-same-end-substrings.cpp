vector<int> solve(string& s, vector<vector<int>>& queries) {
    vector<int> answer;
    for (auto& q : queries) {
        int l = q[0];
        int r = q[1];
        int count = 0;
        for (int i = l; i <= r; i++) {
            for (int j = i; j <= r; j++) {
                if (s[i] == s[j]) {
                    count++;
                }
            }
        }
        answer.push_back(count);
    }
    return answer;
}
