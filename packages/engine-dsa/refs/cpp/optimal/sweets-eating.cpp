vector<int> solve(vector<int>& penalty, int m) {
    vector<int> a = penalty;
    sort(a.begin(), a.end());
    vector<int> answer;
    int prefix = 0;
    for (int k = 1; k <= (int)a.size(); k++) {
        prefix += a[k - 1];
        int earlier = k > m ? answer[k - m - 1] : 0;
        answer.push_back(prefix + earlier);
    }
    return answer;
}
