int finishTime(int course, vector<vector<int>>& prereqs, vector<int>& time) {
    int start = 0;
    for (int before : prereqs[course]) start = max(start, finishTime(before, prereqs, time));
    return start + time[course - 1];
}

int solve(int n, vector<vector<int>>& relations, vector<int>& time) {
    vector<vector<int>> prereqs(n + 1);
    for (auto& r : relations) prereqs[r[1]].push_back(r[0]);
    int answer = 0;
    for (int c = 1; c <= n; c++) answer = max(answer, finishTime(c, prereqs, time));
    return answer;
}
