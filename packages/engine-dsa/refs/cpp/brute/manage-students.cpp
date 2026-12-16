vector<Result> solve(vector<int>& roll, vector<string>& names) {
    int n = roll.size();
    vector<Result> students;
    for (int i = 0; i < n; i++) students.push_back(Result());
    for (int i = 0; i < n; i++) students[i].roll = roll[i];
    for (int i = 0; i < n; i++) students[i].name = names[i];
    return students;
}
