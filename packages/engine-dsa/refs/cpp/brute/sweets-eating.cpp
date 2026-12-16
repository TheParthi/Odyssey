vector<int> solve(vector<int>& penalty, int m) {
    vector<int> a = penalty;
    sort(a.begin(), a.end());
    vector<int> answer;
    for (int k = 1; k <= (int) a.size(); k++) {
        int total = 0;
        for (int j = 0; j < k; j++) {
            int day = j / m + 1;
            total += day * a[k - 1 - j];
        }
        answer.push_back(total);
    }
    return answer;
}
